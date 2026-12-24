import pymssql

def getConnection():
  server = "KIRILL"
  user = "kirill"
  password = "kirill123!"
  conn = pymssql.connect(server, user, password, "shoeStore2")
  return conn