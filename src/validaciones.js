// validaciones.js - Funciones que revisan los datos que llegan del cliente.
// Todas devuelven { errores, datos }:
//   - errores: null si todo está bien, o un objeto { campo: "mensaje" }
//   - datos:   los valores ya limpios (sin espacios sobrantes, números convertidos)

const REGEX_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Lista de campos que se pueden escribir en la tabla productos.
// El PATCH solo puede tocar estas columnas: así nadie puede colar un nombre
// de columna arbitrario en la consulta SQL.
const CAMPOS_PRODUCTO = ['nombre', 'descripcion', 'precio', 'stock'];

// ---------- Utilidades pequeñas ----------

function textoVacio(valor) {
  return valor === undefined || valor === null || (typeof valor === 'string' && valor.trim() === '');
}

// Convierte "25.5" o 25.5 en número; devuelve NaN si no es un número válido.
function aNumero(valor) {
  if (typeof valor === 'number') return valor;
  if (typeof valor === 'string' && valor.trim() !== '') return Number(valor);
  return NaN;
}

function resultado(errores, datos) {
  return { errores: Object.keys(errores).length > 0 ? errores : null, datos };
}

// ---------- Validadores de cada campo del producto ----------

const VALIDADORES_PRODUCTO = {
  nombre(valor) {
    if (textoVacio(valor)) return { error: 'El nombre es obligatorio' };
    if (typeof valor !== 'string') return { error: 'El nombre debe ser texto' };
    const nombre = valor.trim();
    if (nombre.length < 2 || nombre.length > 100) {
      return { error: 'El nombre debe tener entre 2 y 100 caracteres' };
    }
    return { valor: nombre };
  },

  descripcion(valor) {
    if (textoVacio(valor)) return { error: 'La descripción es obligatoria' };
    if (typeof valor !== 'string') return { error: 'La descripción debe ser texto' };
    const descripcion = valor.trim();
    if (descripcion.length > 1000) {
      return { error: 'La descripción no puede superar los 1000 caracteres' };
    }
    return { valor: descripcion };
  },

  precio(valor) {
    if (textoVacio(valor)) return { error: 'El precio es obligatorio' };
    const numero = aNumero(valor);
    if (!Number.isFinite(numero)) return { error: 'El precio debe ser un número' };
    if (numero < 0) return { error: 'El precio debe ser mayor o igual a cero' };
    if (numero > 99999999.99) return { error: 'El precio es demasiado grande' };
    return { valor: Math.round(numero * 100) / 100 }; // máximo 2 decimales
  },

  stock(valor) {
    if (textoVacio(valor)) return { error: 'El stock es obligatorio' };
    const numero = aNumero(valor);
    if (!Number.isInteger(numero)) return { error: 'El stock debe ser un número entero' };
    if (numero < 0) return { error: 'El stock debe ser mayor o igual a cero' };
    if (numero > 2147483647) return { error: 'El stock es demasiado grande' };
    return { valor: numero };
  }
};

// ---------- Validaciones que se usan en las rutas ----------

// parcial = false -> POST y PUT: todos los campos son obligatorios.
// parcial = true  -> PATCH: solo se validan los campos que lleguen.
function validarProducto(body, parcial = false) {
  const entrada = body && typeof body === 'object' ? body : {};
  const errores = {};
  const datos = {};

  if (parcial && !CAMPOS_PRODUCTO.some((campo) => entrada[campo] !== undefined)) {
    errores.general = 'Envía al menos un campo para actualizar: nombre, descripcion, precio o stock';
    return resultado(errores, datos);
  }

  for (const campo of CAMPOS_PRODUCTO) {
    const valor = entrada[campo];

    if (valor === undefined) {
      if (!parcial) errores[campo] = VALIDADORES_PRODUCTO[campo](valor).error;
      continue;
    }

    const r = VALIDADORES_PRODUCTO[campo](valor);
    if (r.error) errores[campo] = r.error;
    else datos[campo] = r.valor;
  }

  return resultado(errores, datos);
}

function validarCorreo(valor, errores) {
  const correo = typeof valor === 'string' ? valor.trim().toLowerCase() : '';
  if (!correo) errores.correo = 'El correo es obligatorio';
  else if (correo.length > 100 || !REGEX_CORREO.test(correo)) errores.correo = 'El correo no es válido';
  return correo;
}

function validarRegistro(body) {
  const entrada = body && typeof body === 'object' ? body : {};
  const errores = {};

  const nombre = typeof entrada.nombre === 'string' ? entrada.nombre.trim() : '';
  if (!nombre) errores.nombre = 'El nombre es obligatorio';
  else if (nombre.length < 2 || nombre.length > 80) errores.nombre = 'El nombre debe tener entre 2 y 80 caracteres';

  const correo = validarCorreo(entrada.correo, errores);

  const password = typeof entrada.password === 'string' ? entrada.password : '';
  if (!password) errores.password = 'La contraseña es obligatoria';
  else if (password.length < 8) errores.password = 'La contraseña debe tener al menos 8 caracteres';
  else if (Buffer.byteLength(password, 'utf8') > 72) errores.password = 'La contraseña es demasiado larga (máximo 72 caracteres)'; // límite de bcrypt

  // Fíjate: NO se lee ningún campo "rol". Aunque el cliente lo envíe, se ignora.
  return resultado(errores, { nombre, correo, password });
}

function validarLogin(body) {
  const entrada = body && typeof body === 'object' ? body : {};
  const errores = {};

  const correo = validarCorreo(entrada.correo, errores);
  const password = typeof entrada.password === 'string' ? entrada.password : '';
  if (!password) errores.password = 'La contraseña es obligatoria';

  return resultado(errores, { correo, password });
}

// Convierte el :id de la URL en número. Devuelve null si no es un entero positivo.
function validarId(valor) {
  if (!/^[1-9]\d*$/.test(String(valor))) return null;
  const id = Number(valor);
  return id <= 2147483647 ? id : null;
}

module.exports = { validarProducto, validarRegistro, validarLogin, validarId };
