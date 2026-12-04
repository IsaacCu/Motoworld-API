-- =====================================================================
-- MOTOWORLD - Script de base de datos
-- Ejecutar UNA sola vez (si se ejecuta de nuevo, los repuestos de
-- ejemplo se insertarán otra vez). Requiere MySQL 8.0.16 o superior
-- para que las restricciones CHECK se apliquen.
-- =====================================================================

CREATE DATABASE IF NOT EXISTS motoworld
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
USE motoworld;

-- ---------------------------------------------------------------------
-- Tabla usuarios
-- 'password' guarda el HASH de bcrypt (60 caracteres), nunca la clave real.
-- 'rol' vale 'asesor' por defecto: así, cualquier cuenta nueva es asesor.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS usuarios (
  id        INT          NOT NULL AUTO_INCREMENT,
  nombre    VARCHAR(80)  NOT NULL,
  correo    VARCHAR(100) NOT NULL,
  password  VARCHAR(255) NOT NULL,
  rol       ENUM('admin', 'asesor') NOT NULL DEFAULT 'asesor',
  PRIMARY KEY (id),
  UNIQUE KEY uq_usuarios_correo (correo)
) ENGINE = InnoDB;

-- ---------------------------------------------------------------------
-- Tabla productos (repuestos)
-- Las restricciones CHECK evitan precios y stock negativos aunque
-- alguien intente insertar datos directamente en MySQL.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS productos (
  id           INT           NOT NULL AUTO_INCREMENT,
  nombre       VARCHAR(100)  NOT NULL,
  descripcion  TEXT          NOT NULL,
  precio       DECIMAL(10,2) NOT NULL,
  stock        INT           NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  CONSTRAINT chk_productos_precio CHECK (precio >= 0),
  CONSTRAINT chk_productos_stock  CHECK (stock >= 0)
) ENGINE = InnoDB;

-- Nota sobre relaciones: en este proyecto las dos tablas son independientes
-- (el inventario no depende de qué usuario lo creó), por eso no hay llaves
-- foráneas. Si algún día se quisiera registrar quién creó cada repuesto,
-- se agregaría una columna usuario_id con FOREIGN KEY hacia usuarios(id).

-- ---------------------------------------------------------------------
-- Repuestos de ejemplo (precios en pesos colombianos)
-- ---------------------------------------------------------------------
INSERT INTO productos (nombre, descripcion, precio, stock) VALUES
  ('Pastillas de freno delanteras', 'Juego de pastillas de freno delanteras para motos de 125 a 200 cc.', 28000.00, 24),
  ('Kit de arrastre', 'Cadena, piñón y corona. Compatible con motos de 150 cc.', 120000.00, 8),
  ('Bujía NGK CR7HSA', 'Bujía de encendido para motos de 100 a 125 cc.', 12000.00, 60),
  ('Filtro de aceite', 'Filtro de aceite de repuesto para motos de 150 a 200 cc.', 15000.00, 35),
  ('Cadena de transmisión 428H', 'Cadena reforzada de 118 eslabones.', 75000.00, 4),
  ('Batería 12V 9Ah', 'Batería sellada libre de mantenimiento.', 135000.00, 6),
  ('Llanta trasera 90/90-17', 'Llanta para uso mixto, calle y destapado.', 160000.00, 0),
  ('Aceite 20W-50 (1 litro)', 'Aceite mineral para motores de cuatro tiempos.', 32000.00, 48);
