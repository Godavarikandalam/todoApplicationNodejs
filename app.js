const express = require('express')
const {open} = require('sqlite')
const path = require('path')
const sqlite3 = require('sqlite3')

const app = express()

app.use(express.json())

const dbPath = path.join(__dirname, 'todoApplication.db')

let db = null

const inititalizeDBAndServer = async () => {
  try {
    db = await open({
      filename: dbPath,
      driver: sqlite3.Database,
    })
    app.listen(3000, () => {
      console.log('Server Running at http://localhost:3000/')
    })
  } catch (e) {
    console.log(`DB Error:${e.message}`)
    process.exit(1)
  }
}

inititalizeDBAndServer()

const hasStatusAndPriorityProperties = requestQuery => {
  return (
    requestQuery.priority !== undefined && requestQuery.status !== undefined
  )
}

const hasStatusProperties = requestQuery => {
  return requestQuery.status !== undefined
}

const hasPriorityProperties = requestQuery => {
  return requestQuery.priority !== undefined
}

app.get('/todos/', async (request, response) => {
  const {status, priority, search_q = ''} = request.query
  let data = null
  let getQuery = ''
  switch (true) {
    case hasStatusAndPriorityProperties(request.query):
      getQuery = `SELECT * FROM todo WHERE todo LIKE '%${search_q}%' AND status like '${status}' AND priority like '${priority}' ORDER BY id`
      break
    case hasPriorityProperties(request.query):
      getQuery = `SELECT * FROM todo WHERE todo LIKE '%${search_q}%' AND priority like '${priority}' ORDER BY id`
      break
    case hasStatusProperties(request.query):
      getQuery = `SELECT * FROM todo WHERE todo LIKE '%${search_q}%' AND status like '${status}' ORDER BY id`
      break
    default:
      getQuery = `SELECT * FROM todo WHERE todo LIKE '%${search_q}%' ORDER BY id`
  }

  const todoData = await db.all(getQuery)
  response.send(todoData)
})

app.get('/todos/:todoId/', async (request, response) => {
  const {todoId} = request.params
  const todoByIdQuery = `SELECT * FROM todo WHERE id=${todoId}`
  const todoById = await db.get(todoByIdQuery)
  response.send(todoById)
})

app.post('/todos/', async (request, response) => {
  const todoDetails = request.body
  const {id, todo, priority, status} = todoDetails
  const todoAddQuery = `INSERT INTO todo(id,todo,priority,status) VALUES (${id},'${todo}','${priority}','${status}')`
  await db.run(todoAddQuery)
  response.send('Todo Successfully Added')
})

app.put('/todos/:todoId/', async (request, response) => {
  const {todoId} = request.params
  const todoDetails = request.body
  let updatedColumn = ''
  switch (true) {
    case todoDetails.status !== undefined:
      updatedColumn = 'Status'
      break
    case todoDetails.priority !== undefined:
      updatedColumn = 'Priority'
      break
    case todoDetails.todo !== undefined:
      updatedColumn = 'Todo'
      break
  }
  const previousTodoQuery = `SELECT * FROM todo WHERE id= ${todoId}`
  const previousTodo = await db.get(previousTodoQuery)
  const {
    todo = previousTodo.todo,
    status = previousTodo.status,
    priority = previousTodo.priority,
  } = request.body
  const todoUpdateQuery = `UPDATE todo SET todo='${todo}',priority='${priority}',status = '${status}' WHERE id=${todoId}`
  await db.run(todoUpdateQuery)
  response.send(`${updatedColumn} Updated`)
})

app.delete('/todos/:todoId/', async (request, response) => {
  const {todoId} = request.params
  const todoDeleteQuery = `DELETE FROM todo WHERE id=${todoId}`
  await db.run(todoDeleteQuery)
  response.send('Todo Deleted')
})

module.exports = app
