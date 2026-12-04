// server.js - Punto de entrada: arma la aplicación Express y la enciende.
require('dotenv').config(); // IMPORTANTE: va primero, para que .env esté cargado antes de usar process.env

const express = require('express');
const cors = require('cors');
const pool = require('./db');
const authRoutes = require('./routes/auth.routes');
const productosRoutes = require('./routes/productos.routes');

if (!process.env.JWT_SECRET) {
  console.error('Falta JWT_SECRET en el archivo .env');
  process.exit(1);
}

const app = express();
const PORT = process.env.PORT || 3000;

// CORS: solo las direcciones del frontend pueden llamar a esta API desde el navegador
const origenesPermitidos = (process.env.FRONTEND_URL || '')
  .split(',')
  .map((origen) => origen.trim())
  .filter(Boolean);
app.use(cors({ origin: origenesPermitidos }));

// Convierte el cuerpo JSON de las peticiones en req.body
app.use(express.json());

// Prueba rápida: abrir http://localhost:3000/ en el navegador
app.get('/', (req, res) => {
  res.json({ mensaje: 'API de MOTOWORLD funcionando' });
});

app.use('/api/auth', authRoutes);
app.use('/api/productos', productosRoutes);

// Ruta que no existe
app.use((req, res) => {
  res.status(404).json({ mensaje: 'Ruta no encontrada' });
});

// Manejador central de errores: aquí llegan todos los next(error) de las rutas.
// Nunca se envía al cliente el detalle técnico del error.
app.use((error, req, res, next) => {
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ mensaje: 'El cuerpo de la petición no es un JSON válido' });
  }
  if (error.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({ mensaje: 'Ya existe un registro con ese valor' });
  }
  if (error.code === 'ER_CHECK_CONSTRAINT_VIOLATED') {
    return res.status(400).json({ mensaje: 'Los datos no cumplen las restricciones de la base de datos' });
  }
  const erroresDeConexion = ['ECONNREFUSED', 'PROTOCOL_CONNECTION_LOST', 'ER_ACCESS_DENIED_ERROR', 'ER_BAD_DB_ERROR'];
  if (erroresDeConexion.includes(error.code)) {
    console.error('Error de conexión con MySQL:', error.code);
    return res.status(500).json({ mensaje: 'No hay conexión con la base de datos' });
  }
  console.error('Error inesperado:', error);
  res.status(500).json({ mensaje: 'Error interno del servidor' });
});

// Antes de aceptar peticiones, comprobamos que MySQL responde
async function iniciar() {
  try {
    const conexion = await pool.getConnection();
    conexion.release();
    console.log('Conectado a MySQL');
  } catch (error) {
    console.error('No se pudo conectar a MySQL. Revisa el archivo .env:', error.message);
    process.exit(1);
  }
  app.listen(PORT, () => console.log(`MOTOWORLD API escuchando en http://localhost:${PORT}`));
}

iniciar();
