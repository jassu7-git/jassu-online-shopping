"""Prefer native mysqlclient (MySQLdb) for MySQL 8.0 caching_sha2_password support,
and fall back to PyMySQL only when mysqlclient is not installed."""
try:
    import MySQLdb  # noqa: F401
except ImportError:
    try:
        import pymysql

        pymysql.install_as_MySQLdb()
    except ImportError:
        pass
