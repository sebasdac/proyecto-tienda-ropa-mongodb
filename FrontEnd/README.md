# Front-end Tienda de Ropa

Interfaz web separada de la API. Utiliza JavaScript `fetch` para consumir los endpoints protegidos mediante AJAX y Bootstrap no es necesario.

## Ejecutar

1. Iniciar MongoDB.
2. Configurar y ejecutar la API:

```powershell
cd API
python run.py
```

3. Servir esta carpeta desde la raíz del repositorio:

```powershell
cd FrontEnd
python -m http.server 8080
```

4. Abrir `http://localhost:8080`.
5. Iniciar sesión con las credenciales de `API/.env` (`API_USERNAME` y `API_PASSWORD`).

## Funciones

- CRUD de prendas.
- Consulta de usuarios, marcas y ventas.
- Visualización de los tres reportes de la API.
- Manejo de token Bearer y cierre de sesión.

La URL base predeterminada es `http://127.0.0.1:5000`. Puede cambiarse al inicio de `app.js` mediante `API_BASE_URL`.
