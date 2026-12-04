// productos.routes.js - CRUD del inventario. Cuelga de /api/productos (ver server.js).
const express = require('express');
const pool = require('../db');
const { validarProducto, validarId } = require('../validaciones');
const { verificarToken, soloAdmin } = require('../middlewares/auth.middleware');

const router = express.Router();

// Todas las rutas de este archivo exigen un token válido
router.use(verificarToken);

// ---------- Funciones de ayuda ----------

const COLUMNAS = 'id, nombre, descripcion, precio, stock';

// MySQL devuelve DECIMAL como texto ("28000.00"); lo convertimos a número.
function formatear(fila) {
  return { ...fila, precio: Number(fila.precio) };
}

async function buscarPorId(id) {
  const [filas] = await pool.execute(`SELECT ${COLUMNAS} FROM productos WHERE id = ?`, [id]);
  return filas.length > 0 ? formatear(filas[0]) : null;
}

// Middleware: revisa que :id sea un entero positivo y lo guarda en req.idProducto
function idValido(req, res, next) {
  const id = validarId(req.params.id);
  if (!id) return res.status(400).json({ errores: { id: 'El id debe ser un número entero positivo' } });
  req.idProducto = id;
  next();
}

// ---------- Rutas ----------

// GET /api/productos  (admin y asesor)
// Opcional: /api/productos?buscar=freno filtra por nombre
router.get('/', async (req, res, next) => {
  try {
    const buscar = typeof req.query.buscar === 'string' ? req.query.buscar.trim() : '';
    let filas;
    if (buscar) {
      [filas] = await pool.execute(
        `SELECT ${COLUMNAS} FROM productos WHERE nombre LIKE ? ORDER BY id`,
        [`%${buscar}%`]
      );
    } else {
      [filas] = await pool.execute(`SELECT ${COLUMNAS} FROM productos ORDER BY id`);
    }
    res.status(200).json(filas.map(formatear));
  } catch (error) {
    next(error);
  }
});

// GET /api/productos/:id  (admin y asesor)
router.get('/:id', idValido, async (req, res, next) => {
  try {
    const producto = await buscarPorId(req.idProducto);
    if (!producto) return res.status(404).json({ mensaje: 'Repuesto no encontrado' });
    res.status(200).json(producto);
  } catch (error) {
    next(error);
  }
});

// POST /api/productos  (solo admin)
router.post('/', soloAdmin, async (req, res, next) => {
  try {
    const { errores, datos } = validarProducto(req.body, false);
    if (errores) return res.status(400).json({ errores });

    const [resultado] = await pool.execute(
      'INSERT INTO productos (nombre, descripcion, precio, stock) VALUES (?, ?, ?, ?)',
      [datos.nombre, datos.descripcion, datos.precio, datos.stock]
    );

    res.status(201).json(await buscarPorId(resultado.insertId));
  } catch (error) {
    next(error);
  }
});

// PUT /api/productos/:id  (solo admin) - reemplaza TODOS los campos
router.put('/:id', soloAdmin, idValido, async (req, res, next) => {
  try {
    const { errores, datos } = validarProducto(req.body, false);
    if (errores) return res.status(400).json({ errores });

    if (!(await buscarPorId(req.idProducto))) {
      return res.status(404).json({ mensaje: 'Repuesto no encontrado' });
    }

    await pool.execute(
      'UPDATE productos SET nombre = ?, descripcion = ?, precio = ?, stock = ? WHERE id = ?',
      [datos.nombre, datos.descripcion, datos.precio, datos.stock, req.idProducto]
    );

    res.status(200).json(await buscarPorId(req.idProducto));
  } catch (error) {
    next(error);
  }
});

// PATCH /api/productos/:id  (solo admin) - cambia SOLO los campos enviados
router.patch('/:id', soloAdmin, idValido, async (req, res, next) => {
  try {
    const { errores, datos } = validarProducto(req.body, true);
    if (errores) return res.status(400).json({ errores });

    if (!(await buscarPorId(req.idProducto))) {
      return res.status(404).json({ mensaje: 'Repuesto no encontrado' });
    }

    // "datos" solo contiene claves de la lista CAMPOS_PRODUCTO (ver validaciones.js),
    // por eso es seguro usarlas como nombres de columna. Los VALORES van con "?".
    const columnas = Object.keys(datos);
    const asignaciones = columnas.map((columna) => `${columna} = ?`).join(', ');
    const valores = columnas.map((columna) => datos[columna]);

    await pool.execute(`UPDATE productos SET ${asignaciones} WHERE id = ?`, [...valores, req.idProducto]);

    res.status(200).json(await buscarPorId(req.idProducto));
  } catch (error) {
    next(error);
  }
});

// DELETE /api/productos/:id  (solo admin)
router.delete('/:id', soloAdmin, idValido, async (req, res, next) => {
  try {
    const [resultado] = await pool.execute('DELETE FROM productos WHERE id = ?', [req.idProducto]);
    if (resultado.affectedRows === 0) {
      return res.status(404).json({ mensaje: 'Repuesto no encontrado' });
    }
    res.status(204).send(); // 204 = hecho, y no hay contenido que devolver
  } catch (error) {
    next(error);
  }
});

module.exports = router;
