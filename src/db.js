// db.js - Conexión a MySQL.
// Un "pool" es un grupo de conexiones listas para usarse: cada petición toma
// una, ejecuta su consulta y la devuelve. Es más eficiente que abrir y cerrar
// una conexión nueva en cada petición.
// Las variables process.env.* se cargan desde .env (dotenv se configura en server.js
// ANTES de importar este archivo).
const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

module.exports = pool;
