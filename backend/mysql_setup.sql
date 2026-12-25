-- Jassu Online Shopping - MySQL 8.0 Database Setup Script
-- Run from the repository root in Windows PowerShell with the MySQL 8.0 CLI:
--   mysql -u root -p -e 'source backend/mysql_setup.sql'
-- Or open this file in MySQL Workbench and execute it.
-- This script uses MySQL syntax and is not compatible with SQLite.

CREATE DATABASE IF NOT EXISTS `jassu_online_shopping`
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_unicode_ci;

USE `jassu_online_shopping`;

SELECT DATABASE() AS `current_database`;
SHOW TABLES;
