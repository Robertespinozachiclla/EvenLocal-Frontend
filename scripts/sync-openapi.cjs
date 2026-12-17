const fs = require('node:fs');
const path = require('node:path');
const { requests, routeShape, writeOpenApi } = require('./write-openapi.cjs');

const sourceUrl = process.env.OPENAPI_URL || 'http://localhost:8080/v3/api-docs';
const collectionPath = path.resolve(__dirname, '../../postman_collection.json');
const outputPath = path.resolve(__dirname, '../src/openapi/openapi.yaml');

const operationNames = {
  'PUT /propietario/local/{idLocal}': 'updateOwnerLocal',
  'PUT /admin/servicio/{idServicio}': 'updateServiceAdmin',
  'POST /usuario/registrar': 'registerUser',
  'POST /usuario/solicitud-propietario': 'requestOwnerAccess',
  'POST /usuario/login': 'loginUser',
  'POST /reserva': 'createReservation',
  'POST /resena': 'createReview',
  'POST /propietario/imagen': 'addLocalImage',
  'POST /propietario/imagen/archivos': 'uploadLocalImages',
  'POST /propietario/bloqueo': 'createScheduleBlock',
  'POST /pago': 'registerPayment',
  'POST /local/publicar': 'publishLocal',
  'POST /admin/servicio': 'registerServiceAdmin',
  'PATCH /reserva/{idReserva}/cancelar': 'cancelReservation',
  'PATCH /propietario/reserva/{idReserva}/rechazar': 'rejectReservationOwner',
  'PATCH /propietario/reserva/{idReserva}/aceptar': 'acceptReservationOwner',
  'PATCH /propietario/resena/{idResena}/responder': 'replyToReview',
  'PATCH /propietario/local/{idLocal}/reactivar': 'reactivateOwnerLocal',
  'PATCH /propietario/local/{idLocal}/pausar': 'pauseOwnerLocal',
  'PATCH /admin/resena/{idResena}/visibilidad': 'setReviewVisibilityAdmin',
  'PATCH /admin/pago/{idPago}/rechazar': 'rejectPaymentAdmin',
  'PATCH /admin/pago/{idPago}/aprobar': 'approvePaymentAdmin',
  'PATCH /admin/local/{idLocal}/rechazar': 'rejectLocalAdmin',
  'PATCH /admin/local/{idLocal}/aprobar': 'approveLocalAdmin',
  'PATCH /admin/solicitudes-propietario/{idUsuario}': 'reviewOwnerApplication',
  'GET /usuario/perfil': 'getProfile',
  'GET /usuario/solicitud-propietario': 'getOwnerApplication',
  'GET /admin/solicitudes-propietario': 'listOwnerApplications',
  'GET /servicio/publico/listar': 'listPublicServices',
  'GET /reserva/mis-reservas': 'listMyReservations',
  'GET /propietario/reserva': 'listOwnerReservations',
  'GET /propietario/local': 'listOwnerLocals',
  'GET /propietario/bloqueo/local/{idLocal}': 'listScheduleBlocks',
  'GET /pago/reserva/{idReserva}': 'listPaymentsForReservation',
  'GET /local/publico/{idLocal}': 'getPublicLocal',
  'GET /local/publico/{idLocal}/disponibilidad': 'getPublicAvailability',
  'GET /local/publico/{idLocal}/resenas': 'listLocalReviews',
  'GET /local/publico/imagen/{idImagenLocal}': 'getLocalImageFile',
  'GET /local/publico/buscar': 'searchPublicLocals',
  'GET /local/publico/mas-reservados': 'listMostBookedLocals',
  'GET /admin/pago/pendientes': 'listPendingPayments',
  'GET /admin/local/pendientes': 'listPendingLocals',
  'DELETE /propietario/imagen/{idImagenLocal}': 'deleteLocalImage',
  'DELETE /propietario/bloqueo/{idBloqueoHorario}': 'deleteScheduleBlock',
};

const requiredResponseProperties = {
  ServicioReservado: ['idServicio', 'nombre', 'unidadCobro', 'precioUnitario', 'subtotal'],
  LocalPopular: ['local', 'reservas'],
  ResponseSolicitudPropietario: [
    'idUsuario', 'razonSocial', 'ruc', 'direccionFiscal', 'representante', 'correoContacto', 'telefonoContacto', 'estado', 'fechaEnvio'
  ],
  HorarioOcupado: ['fechaInicio', 'fechaFin'],
  ResponseBloqueoHorario: ['idBloqueoHorario', 'idLocal', 'fechaInicio', 'fechaFin'],
  ResponseImagenLocal: ['idImagenLocal', 'idLocal', 'urlImagen', 'orden'],
  ResponseLocal: [
    'idLocal', 'idUsuario', 'nombre', 'direccion', 'distrito', 'ciudad',
    'capacidad', 'precioPorHora', 'tipoReserva', 'politicaCancelacion',
    'estado', 'servicios', 'imagenes',
  ],
  ResponsePago: ['idPago', 'idReserva', 'monto', 'metodo', 'estado'],
  ResponseResena: ['idResena', 'idReserva', 'calificacion', 'visible'],
  ResponseReserva: [
    'idReserva', 'idUsuario', 'idLocal', 'fechaInicio', 'fechaFin',
    'cantidadPersonas', 'precioPorHora', 'montoTotal', 'fechaExpiracion', 'estado',
  ],
  ResponseServicio: ['idServicio', 'nombre'],
  ResponseUsuario: ['idUsuario', 'nombre', 'apellido', 'correo', 'rol', 'activo'],
  ResponseLogin: ['token', 'usuario'],
};

async function main() {
  const response = await fetch(sourceUrl, { signal: AbortSignal.timeout(15000) });
  if (!response.ok) {
    throw new Error(`OpenAPI returned HTTP ${response.status} from ${sourceUrl}`);
  }

  const backend = await response.json();
  const collection = JSON.parse(fs.readFileSync(collectionPath, 'utf8'));
  const document = {
    openapi: '3.0.3',
    info: { title: 'EvenLoc API', version: '1.0.0', description: 'API de locales, reservas, pagos y reseñas.' },
    servers: [{ url: collection.variable.find(({ key }) => key === 'baseUrl').value }],
    paths: {},
    components: {
      schemas: backend.components.schemas,
      securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
    },
  };
  const requiredRoutes = new Map(Object.keys(operationNames).map((key) => [routeShape(key), key]));
  const seen = new Set();
  for (const item of requests(collection.item)) {
    const { request } = item;
    const route = '/' + request.url.path.join('/').replace(/\{\{([^}]+)\}\}/g, '{$1}');
    const key = requiredRoutes.get(routeShape(`${request.method} ${route}`));
    if (!key || seen.has(key)) throw new Error(`Unknown or duplicate Postman request: ${request.method} ${route}`);
    seen.add(key);
    const [verb, canonicalPath] = key.split(' ');
    const method = verb.toLowerCase();
    const operation = backend.paths[canonicalPath]?.[method];
    if (!operation) throw new Error(`Missing SpringDoc operation: ${key}`);
    const actualQuery = (operation.parameters || []).filter((parameter) => parameter.in === 'query').map(({ name }) => name);
    const postmanQuery = (request.url.query || []).map(({ key: name }) => name);
    if (actualQuery.sort().join() !== postmanQuery.sort().join() || Boolean(request.body) !== Boolean(operation.requestBody)) {
      throw new Error(`Postman parameters or body do not match SpringDoc: ${key}`);
    }
    const usesToken = request.auth?.type === 'bearer';
    const isPublic = canonicalPath === '/usuario/login' || canonicalPath === '/usuario/registrar'
      || (verb === 'GET' && (canonicalPath.startsWith('/local/publico/') || canonicalPath.startsWith('/servicio/publico/')));
    if (usesToken === isPublic) throw new Error(`Postman authentication does not match the backend: ${key}`);

    operation.operationId = operationNames[key];
    operation.summary = item.name;
    operation.security = usesToken ? [{ bearerAuth: [] }] : [];
    if (canonicalPath.startsWith('/admin/')) operation.description = 'Requiere el rol ADMINISTRADOR.';
    if (canonicalPath.startsWith('/propietario/') || canonicalPath === '/local/publicar') {
      operation.description = 'Requiere el rol PROPIETARIO.';
    }
    for (const response of Object.values(operation.responses)) {
      const content = response.content;
      if (content?.['*/*']) {
        content['application/json'] = content['*/*'];
        delete content['*/*'];
      }
    }
    if (usesToken) {
      operation.responses['401'] ??= { description: 'Token ausente, inválido o expirado.' };
      operation.responses['403'] ??= { description: 'Permisos insuficientes para realizar la operación.' };
    }
    (document.paths[canonicalPath] ??= {})[method] = operation;
  }
  if (seen.size !== requiredRoutes.size) {
    throw new Error(`Missing Postman operations: ${[...requiredRoutes.values()].filter((key) => !seen.has(key)).join(', ')}`);
  }

  for (const [schemaName, required] of Object.entries(requiredResponseProperties)) {
    const schema = document.components?.schemas?.[schemaName];
    if (!schema) throw new Error(`OpenAPI schema is missing: ${schemaName}`);
    schema.required = required;
  }

  for (const schema of Object.values(document.components.schemas)) {
    for (const [name, property] of Object.entries(schema.properties || {})) {
      if (!schema.required?.includes(name) && property.type) property.nullable = true;
    }
  }
  writeOpenApi(document, collection, outputPath);
  console.log(`Generated OpenAPI 3.0 with ${seen.size} Postman operations and SpringDoc schemas.`);
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
