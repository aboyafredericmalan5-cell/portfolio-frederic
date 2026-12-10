-- Portfolio — schéma MySQL 8 à jour (migration Alembic 41f986b6a3d2)
-- Importer UNIQUEMENT dans une base vide avec la collation utf8mb4.
-- Ce fichier contient la version Alembic ; ne pas le combiner avec db upgrade sur une base non vide.
-- Aucun compte administrateur : exécuter `flask --app run seed` après import.

CREATE TABLE alembic_version (
    version_num VARCHAR(32) NOT NULL, 
    CONSTRAINT alembic_version_pkc PRIMARY KEY (version_num)
);

CREATE TABLE education (
    id INTEGER NOT NULL AUTO_INCREMENT, 
    degree VARCHAR(200) NOT NULL, 
    school VARCHAR(200) NOT NULL, 
    start_year INTEGER, 
    end_year INTEGER, 
    description TEXT, 
    sort_order INTEGER NOT NULL, 
    created_at DATETIME DEFAULT (CURRENT_TIMESTAMP), 
    updated_at DATETIME DEFAULT (CURRENT_TIMESTAMP), 
    PRIMARY KEY (id)
);

CREATE TABLE messages (
    id INTEGER NOT NULL AUTO_INCREMENT, 
    name VARCHAR(150) NOT NULL, 
    email VARCHAR(255) NOT NULL, 
    subject VARCHAR(200), 
    body TEXT NOT NULL, 
    is_read BOOL NOT NULL, 
    notified_at DATETIME, 
    created_at DATETIME DEFAULT (CURRENT_TIMESTAMP), 
    updated_at DATETIME DEFAULT (CURRENT_TIMESTAMP), 
    PRIMARY KEY (id)
);

CREATE TABLE profile (
    id INTEGER NOT NULL AUTO_INCREMENT, 
    full_name VARCHAR(150) NOT NULL, 
    title VARCHAR(200) NOT NULL, 
    bio TEXT, 
    photo_url VARCHAR(500), 
    email VARCHAR(255), 
    phone VARCHAR(50), 
    location VARCHAR(150), 
    website VARCHAR(500), 
    github_url VARCHAR(500), 
    linkedin_url VARCHAR(500), 
    twitter_url VARCHAR(500), 
    availability VARCHAR(100), 
    created_at DATETIME DEFAULT (CURRENT_TIMESTAMP), 
    updated_at DATETIME DEFAULT (CURRENT_TIMESTAMP), 
    PRIMARY KEY (id)
);

CREATE TABLE projects (
    id INTEGER NOT NULL AUTO_INCREMENT, 
    title VARCHAR(200) NOT NULL, 
    description TEXT, 
    image_url VARCHAR(500), 
    demo_url VARCHAR(500), 
    repo_url VARCHAR(500), 
    tech_stack VARCHAR(500), 
    featured BOOL NOT NULL, 
    sort_order INTEGER NOT NULL, 
    created_at DATETIME DEFAULT (CURRENT_TIMESTAMP), 
    updated_at DATETIME DEFAULT (CURRENT_TIMESTAMP), 
    PRIMARY KEY (id)
);

CREATE TABLE services (
    id INTEGER NOT NULL AUTO_INCREMENT, 
    title VARCHAR(200) NOT NULL, 
    description TEXT, 
    icon VARCHAR(100), 
    sort_order INTEGER NOT NULL, 
    created_at DATETIME DEFAULT (CURRENT_TIMESTAMP), 
    updated_at DATETIME DEFAULT (CURRENT_TIMESTAMP), 
    PRIMARY KEY (id)
);

CREATE TABLE settings (
    id INTEGER NOT NULL AUTO_INCREMENT, 
    `key` VARCHAR(100) NOT NULL, 
    value TEXT, 
    created_at DATETIME DEFAULT (CURRENT_TIMESTAMP), 
    updated_at DATETIME DEFAULT (CURRENT_TIMESTAMP), 
    PRIMARY KEY (id), 
    UNIQUE (`key`)
);

CREATE TABLE skills (
    id INTEGER NOT NULL AUTO_INCREMENT, 
    name VARCHAR(100) NOT NULL, 
    category VARCHAR(50) NOT NULL, 
    level INTEGER NOT NULL, 
    icon VARCHAR(100), 
    sort_order INTEGER NOT NULL, 
    created_at DATETIME DEFAULT (CURRENT_TIMESTAMP), 
    updated_at DATETIME DEFAULT (CURRENT_TIMESTAMP), 
    PRIMARY KEY (id)
);

INSERT INTO alembic_version (version_num) VALUES ('41f986b6a3d2');

