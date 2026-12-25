import pymssql

def getConnection():
  """Возвращает новое соединение с БД shoeStore2 на локальном MSSQL."""
  server = "KIRILL"
  user = "kirill"
  password = "kirill123!"
  conn = pymssql.connect(server, user, password, "shoeStore2")
  return conn