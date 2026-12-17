const fs = require('node:fs');
const path = require('node:path');
const { dump } = require('js-yaml');

function fileName(name) {
  return name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function routeShape(route) {
  return route.replace(/\{[^}]+\}/g, '{}');
}

function* requests(items) {
  for (const item of items) {
    if (item.request) yield item;
    else if (item.item) yield* requests(item.item);
  }
}

function withSchemaRefs(value, target) {
  return JSON.parse(JSON.stringify(value, (key, entry) => {
    if (key === '$ref' && typeof entry === 'string' && entry.startsWith('#/components/schemas/')) {
      return target + entry.slice('#/components/schemas/'.length);
    }
    return entry;
  }));
}

function writeOpenApi(document, collection, outputPath) {
  const directory = path.dirname(outputPath);
  const routeIndex = new Map(Object.keys(document.paths).map((route) => [routeShape(route), route]));
  const paths = {};
  const files = new Map();
  const groups = new Set();
  const requestNames = new Set();
  const schemas = document.components.schemas;
  const schemasAsRefs = Object.fromEntries(Object.keys(schemas).map((name) => [
    name, { $ref: `./schemas.yaml#/${name}` },
  ]));

  for (const group of collection.item) {
    const slug = fileName(group.name);
    if (!slug || groups.has(slug) || !Array.isArray(group.item)) {
      throw new Error(`Invalid Postman folder: ${group.name}`);
    }
    groups.add(slug);

    for (const { name, request } of requests(group.item)) {
      const template = '/' + request.url.path.join('/').replace(/\{\{([^}]+)\}\}/g, '{$1}');
      const route = routeIndex.get(routeShape(template));
      const method = request.method.toLowerCase();
      if (!route || !document.paths[route]?.[method]) throw new Error(`Unknown path: ${request.method} ${template}`);

      const endpoint = fileName(name);
      const singleOperationPath = `paths/${slug}/${method}-${endpoint}.yaml`;
      if (!endpoint || requestNames.has(singleOperationPath)) throw new Error(`Invalid or duplicate Postman request name: ${name}`);
      requestNames.add(singleOperationPath);
      if (paths[route]) continue;

      const relativePath = Object.keys(document.paths[route]).length === 1
        ? singleOperationPath
        : `paths/${slug}/${fileName(route)}.yaml`;
      if (files.has(relativePath)) throw new Error(`Duplicate OpenAPI path file: ${relativePath}`);
      paths[route] = { $ref: `./${relativePath}` };
      const pathItem = withSchemaRefs(document.paths[route], '../../schemas.yaml#/');
      files.set(relativePath, dump(pathItem, { noRefs: true, lineWidth: 110 }));
    }
  }

  if (Object.keys(paths).length !== routeIndex.size) throw new Error('Some paths are missing from the Postman folders');
  files.set('schemas.yaml', dump(withSchemaRefs(schemas, '#/'), { noRefs: true, lineWidth: 110 }));
  const root = { ...document, paths, components: { ...document.components, schemas: schemasAsRefs } };
  for (const [relativePath, contents] of files) {
    const destination = path.join(directory, relativePath);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.writeFileSync(destination, contents);
  }
  fs.writeFileSync(outputPath, dump(root, { noRefs: true, lineWidth: 110 }));
}

module.exports = { requests, routeShape, writeOpenApi };
