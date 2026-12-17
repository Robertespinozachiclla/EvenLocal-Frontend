const { spawnSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const fs = require('node:fs/promises');
const { tmpdir } = require('node:os');
const path = require('node:path');

const version = '7.21.0';
const expectedHash = '124727eacdb64fd6c9c1c3a78e353207ec1378d071bbdc15de79b0a30ed2ad6d';
const frontend = path.resolve(__dirname, '..');
const spec = path.join(frontend, 'src/openapi/openapi.yaml');
const output = path.join(frontend, 'src/openapi/client');

async function generatorJar() {
  const jar = process.env.OPENAPI_GENERATOR_JAR || path.join(tmpdir(), `evenloc-openapi-generator-${version}.jar`);
  let contents;
  try {
    contents = await fs.readFile(jar);
  } catch (error) {
    if (error.code !== 'ENOENT' || process.env.OPENAPI_GENERATOR_JAR) throw error;
    const url = `https://repo.maven.apache.org/maven2/org/openapitools/openapi-generator-cli/${version}/openapi-generator-cli-${version}.jar`;
    const response = await fetch(url, { signal: AbortSignal.timeout(120000) });
    if (!response.ok) throw new Error(`Maven Central returned HTTP ${response.status}`);
    contents = Buffer.from(await response.arrayBuffer());
    verify(contents);
    await fs.writeFile(jar, contents);
  }
  verify(contents);
  return jar;
}

function verify(contents) {
  const hash = createHash('sha256').update(contents).digest('hex');
  if (hash !== expectedHash) throw new Error(`Invalid OpenAPI Generator ${version} checksum`);
}

async function main() {
  const jar = await generatorJar();
  const options = process.argv[2] === 'validate'
    ? ['validate', '-i', spec]
    : [
        'generate', '-i', spec, '-g', 'typescript-angular', '-o', output,
        '--additional-properties=ngVersion=21.2.0,providedInRoot=true,useSingleRequestParameter=true,modelPropertyNaming=original,hideGenerationTimestamp=true',
        '--global-property=apiDocs=false,modelDocs=false,apiTests=false,modelTests=false',
        '--openapi-generator-ignore-list=.gitignore,README.md,git_push.sh',
      ];
  const result = spawnSync('java', ['-jar', jar, ...options], { stdio: 'inherit', cwd: frontend });
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
