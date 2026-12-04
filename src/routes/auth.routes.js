// auth.routes.js - Registro, inicio de sesión y perfil.
// Todas las rutas de este archivo cuelgan de /api/auth (ver server.js).
const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../db');
const { validarRegistro, validarLogin } = require('../validaciones');
const { verificarToken } = require('../middlewares/auth.middleware');

const router = express.Router();
const RONDAS_BCRYPT = 10; // "costo" del cifrado: más rondas = más lento y más seguro

// POST /api/auth/registro
router.post('/registro', async (req, res, next) => {
  try {
    const { errores, datos } = validarRegistro(req.body);
    if (errores) return res.status(400).json({ errores });

    // ¿Ya existe ese correo?
    const [existentes] = await pool.execute('SELECT id FROM usuarios WHERE correo = ?', [datos.correo]);
    if (existentes.length > 0) {
      return res.status(409).json({ mensaje: 'El correo ya está registrado' });
    }

    // Guardamos el HASH, nunca la contraseña real
    const hash = await bcrypt.hash(datos.password, RONDAS_BCRYPT);

    // El rol 'asesor' va escrito directamente en la consulta: no depende de lo que envíe el cliente
    const [resultado] = await pool.execute(
      "INSERT INTO usuarios (nombre, correo, password, rol) VALUES (?, ?, ?, 'asesor')",
      [datos.nombre, datos.correo, hash]
    );

    res.status(201).json({
      mensaje: 'Cuenta creada correctamente',
      usuario: { id: resultado.insertId, nombre: datos.nombre, correo: datos.correo, rol: 'asesor' }
    });
  } catch (error) {
    // Dos registros simultáneos con el mismo correo: MySQL rechaza el segundo (UNIQUE)
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ mensaje: 'El correo ya está registrado' });
    }
    next(error);
  }
});

// POST /api/auth/login
router.post('/login', async (req, res, next) => {
  try {
    const { errores, datos } = validarLogin(req.body);
    if (errores) return res.status(400).json({ errores });

    const [filas] = await pool.execute(
      'SELECT id, password FROM usuarios WHERE correo = ?',
      [datos.correo]
    );

    // Mismo mensaje si el correo no existe o la clave está mal: no revelamos cuál falló
    const usuario = filas[0];
    const claveCorrecta = usuario ? await bcrypt.compare(datos.password, usuario.password) : false;
    if (!claveCorrecta) {
      return res.status(401).json({ mensaje: 'Correo o contraseña incorrectos' });
    }

    // El token SOLO contiene el id del usuario (sub). Ni rol, ni correo, ni nombre.
    const token = jwt.sign({ sub: String(usuario.id) }, process.env.JWT_SECRET, { expiresIn: '2h' });

    res.status(200).json({ token });
  } catch (error) {
    next(error);
  }
});

// GET /api/auth/perfil
// verificarToken ya consultó MySQL y dejó el usuario (con su rol actual) en req.usuario.
router.get('/perfil', verificarToken, (req, res) => {
  res.status(200).json({ usuario: req.usuario });
});

module.exports = router;
