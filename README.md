# EvenLocFrontend

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 21.2.31.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.

## Postman, OpenAPI y cliente Angular

1. Importa `../postman_collection.json` en Postman. Usa valores locales para las credenciales y los tokens. Si usas una cuenta nueva para publicar, completa primero la carpeta **Solicitudes de propietario** con los tokens del cliente y del administrador. Después asigna a `tokenPublicacion` el token de la cuenta de propietario aprobada.
2. Para actualizar el contrato después de editar la colección, exporta la colección como Postman v2.1 y guárdala con el mismo nombre. Inicia el backend y ejecuta `npm run refresh:api`. El script toma las operaciones, nombres y autenticación de Postman y obtiene los tipos y las respuestas de SpringDoc. Verifica la correspondencia de rutas, parámetros de consulta y cuerpos antes de escribir `src/openapi/openapi.yaml`. Puedes configurar `OPENAPI_URL` para consultar otra instancia de SpringDoc.
3. Para regenerar desde el contrato guardado ejecuta `npm run generate:api`. Spring Boot puede estar apagado. Se requiere Java 11 o posterior. El script descarga OpenAPI Generator 7.21.0 en el primer uso y valida su suma SHA-256. Para usar un JAR disponible localmente, define `OPENAPI_GENERATOR_JAR` con la ruta al mismo artefacto. `npm run validate:api` valida el contrato por separado.

`src/openapi/openapi.yaml` es el índice del contrato. Cada endpoint tiene su propio YAML en `src/openapi/paths/<grupo>/`, según las carpetas de Postman. Los esquemas compartidos están en `src/openapi/schemas.yaml`.

OpenAPI Generator escribe servicios, modelos e interfaces HTTP en `src/openapi/client`. Los módulos de la aplicación en `src/app/api/modulos` usan ese cliente. La URL sale de `src/app/environments/environments.ts` y el interceptor de Angular agrega el JWT.
