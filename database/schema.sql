-- Struktur tabel Sistem Laundry (MySQL / MariaDB), tanpa data.

CREATE TABLE IF NOT EXISTS users (
  id INT NOT NULL AUTO_INCREMENT,
  username VARCHAR(50) NOT NULL,
  password VARCHAR(255) NOT NULL,
  role ENUM('admin','karyawan') NOT NULL DEFAULT 'karyawan',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY username (username)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS customers (
  id INT NOT NULL AUTO_INCREMENT,
  nama VARCHAR(100) NOT NULL,
  no_hp VARCHAR(20) NOT NULL,
  alamat TEXT DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS services (
  id INT NOT NULL AUTO_INCREMENT,
  nama_layanan VARCHAR(100) NOT NULL,
  kategori ENUM('kilogram','satuan') NOT NULL,
  harga DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  satuan VARCHAR(20) NOT NULL,
  estimasi_hari INT NOT NULL DEFAULT 1,
  status ENUM('aktif','nonaktif') DEFAULT 'aktif',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS transactions (
  id INT NOT NULL AUTO_INCREMENT,
  no_transaksi VARCHAR(50) NOT NULL,
  customer_id INT NOT NULL,
  user_id INT NOT NULL,
  total_harga DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  nominal_dibayar DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  status_pembayaran ENUM('belum_lunas','dp','lunas') NOT NULL DEFAULT 'belum_lunas',
  metode_pembayaran ENUM('cash','qris') NOT NULL DEFAULT 'cash',
  status_cucian ENUM('belum_diproses','diproses','siap_diambil','sudah_diambil') DEFAULT 'belum_diproses',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY no_transaksi (no_transaksi),
  KEY customer_id (customer_id),
  KEY user_id (user_id),
  CONSTRAINT transactions_ibfk_1 FOREIGN KEY (customer_id) REFERENCES customers (id) ON DELETE CASCADE,
  CONSTRAINT transactions_ibfk_2 FOREIGN KEY (user_id) REFERENCES users (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS transaction_details (
  id INT NOT NULL AUTO_INCREMENT,
  transaction_id INT NOT NULL,
  service_id INT NOT NULL,
  jumlah DECIMAL(10,2) NOT NULL DEFAULT 1.00,
  harga_satuan DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  subtotal DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  PRIMARY KEY (id),
  KEY transaction_id (transaction_id),
  KEY service_id (service_id),
  CONSTRAINT transaction_details_ibfk_1 FOREIGN KEY (transaction_id) REFERENCES transactions (id) ON DELETE CASCADE,
  CONSTRAINT transaction_details_ibfk_2 FOREIGN KEY (service_id) REFERENCES services (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS activity_logs (
  id INT NOT NULL AUTO_INCREMENT,
  user_id INT DEFAULT NULL,
  username VARCHAR(50) DEFAULT NULL,
  aktivitas TEXT NOT NULL,
  ip_address VARCHAR(45) DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY user_id (user_id),
  CONSTRAINT activity_logs_ibfk_1 FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
