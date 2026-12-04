# language: es
@products
Característica: Bloque B - Catálogo, Búsqueda, Paginación y Ciclo CRUD en DummyJSON (Products)
  Como QA Engineer evaluando los endpoints de productos de DummyJSON
  Quiero validar consultas, filtros, ordenamiento, alta, edición, eliminación y casos negativos
  Para certificar contratos JSON, relaciones entre requests y comportamiento de persistencia simulada

  @products
  Escenario: Consultar el catálogo general de productos y el detalle individual por ID
    Dado que dispongo de un cliente HTTP para la API de DummyJSON
    Cuando consulto el listado general de productos en GET "/products"
    Entonces la respuesta HTTP debe ser 200 en formato JSON dentro del SLA con estructura paginada y campos obligatorios
    Cuando consulto el detalle individual del primer producto en GET "/products/{id}"
    Entonces el detalle retornado debe responder HTTP 200 coincidiendo en id, título, precio y categoría

  @products
  Escenario: Buscar productos por texto y filtrar por categoría específica
    Dado que dispongo de un cliente HTTP para la API de DummyJSON
    Cuando busco productos con el término "phone" en GET "/products/search"
    Entonces el buscador debe responder HTTP 200 retornando al menos 1 producto coincidente
    Cuando filtro productos por la categoría "smartphones" en GET "/products/category/smartphones"
    Entonces el filtro debe responder HTTP 200 y todos los productos retornados deben pertenecer a la categoría "smartphones"

  @products
  Escenario: Paginar y ordenar productos por precio en orden ascendente
    Dado que dispongo de un cliente HTTP para la API de DummyJSON
    Cuando consulto GET "/products" con limit 10, skip 5, sortBy "price" y order "asc"
    Entonces la respuesta debe devolver HTTP 200 respetando limit 10, skip 5 y exactamente 10 productos
    Y los precios de los productos retornados deben estar ordenados de forma ascendente

  @products
  Escenario: Dar de alta un producto y comprobar el comportamiento simulado sin persistencia
    Dado que dispongo de un cliente HTTP para la API de DummyJSON
    Cuando creo un nuevo producto único mediante POST "/products/add"
    Entonces la respuesta HTTP debe ser 201 asignando un nuevo ID y reflejando título, precio, categoría y marca
    Y al consultar inmediatamente ese nuevo ID en GET "/products/{id}" el servicio devuelve 404 confirmando alta simulada no persistente

  @products
  Escenario: Modificar un producto existente mediante PUT conservando su estructura
    Dado que dispongo de un cliente HTTP para la API de DummyJSON
    Cuando actualizo el título del producto con ID 1 mediante PUT "/products/1"
    Entonces la respuesta HTTP debe ser 200 conservando el ID 1, reflejando el nuevo título y manteniendo precio y categoría

  @products
  Escenario: Eliminar un producto existente mediante DELETE y validar metadatos de borrado lógico
    Dado que dispongo de un cliente HTTP para la API de DummyJSON
    Cuando elimino el producto con ID 1 mediante DELETE "/products/1"
    Entonces la respuesta HTTP debe ser 200 con isDeleted en true y fecha deletedOn en formato ISO-8601

  @products
  Escenario: Validar manejo de producto inexistente y búsqueda sin coincidencias
    Dado que dispongo de un cliente HTTP para la API de DummyJSON
    Cuando consulto el producto inexistente con ID 999999 en GET "/products/999999"
    Entonces el servicio debe responder HTTP 404 con el mensaje "Product with id '999999' not found"
    Cuando busco productos con el término inexistente "zzz_producto_inexistente_999" en GET "/products/search"
    Entonces la respuesta debe ser HTTP 200 con lista de productos vacía y total igual a 0

