// auth.middleware.js - Dos "guardias" que se colocan antes de las rutas protegidas.
// Un middleware recibe (req, res, next): si todo está bien llama a next() y la
// petición sigue; si no, responde con un error y la petición se detiene.
const jwt = require('jsonwebtoken');
const pool = require('../db');

// 1) verificarToken: ¿quién es esta persona? (autenticación -> 401 si falla)
async function verificarToken(req, res, next) {
  try {
    // Paso 1 y 2: leer el encabezado "Authorization: Bearer TOKEN"
    const encabezado = req.headers.authorization || '';
    const [tipo, token] = encabezado.split(' ');
    if (tipo !== 'Bearer' || !token) {
      return res.status(401).json({ mensaje: 'Falta el token. Usa el encabezado Authorization: Bearer TOKEN' });
    }

    // Paso 3: comprobar que el token es auténtico y no ha expirado
    let payload;
    try {
      payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    } catch (error) {
      return res.status(401).json({ mensaje: 'Token inválido o expirado' });
    }

    // Paso 4: el token solo trae el id del usuario en "sub"
    if (!payload.sub) {
      return res.status(401).json({ mensaje: 'Token inválido' });
    }

    // Paso 5 y 6: consultar MySQL en CADA petición para conocer el rol actual
    const [filas] = await pool.execute(
      'SELECT id, nombre, correo, rol FROM usuarios WHERE id = ?',
      [payload.sub]
    );
    if (filas.length === 0) {
      return res.status(401).json({ mensaje: 'El usuario del token ya no existe' });
    }

    // Paso 7: dejar los datos disponibles para los siguientes pasos (sin password)
    req.usuario = filas[0];
    next();
  } catch (error) {
    next(error); // errores inesperados (por ejemplo, MySQL caído) van al manejador de server.js
  }
}

// 2) soloAdmin: ¿tiene permiso? (autorización -> 403 si falla)
// Siempre se usa DESPUÉS de verificarToken, porque necesita req.usuario.
function soloAdmin(req, res, next) {
  if (!req.usuario || req.usuario.rol !== 'admin') {
    return res.status(403).json({ mensaje: 'No tienes permisos para realizar esta acción' });
  }
  next();
}

module.exports = { verificarToken, soloAdmin };
