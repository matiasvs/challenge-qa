# language: es
@performance
Característica: Pruebas de Performance Controladas sobre QuickPizza con Grafana k6
  Como QA Engineer evaluando el rendimiento del entorno público compartido QuickPizza
  Quiero ejecutar escenarios controlados de corta duración y carga moderada con Grafana k6
  Para medir latencia (p50, p90, p95, p99), throughput y tasa de error sin saturar el servicio

  @smoke
  Escenario: Prueba Smoke baseline con 1 VU durante 10 segundos sobre el flujo completo de QuickPizza
    Dado que dispongo del binario Grafana k6 y del target público "https://quickpizza.grafana.com"
    Cuando ejecuto el perfil k6 "smoke" de 1 VU durante 10 segundos sobre "/", "/api/config", "/api/quotes" y "POST /api/pizza"
    Entonces el proceso k6 debe finalizar con código 0 cumpliendo todos los thresholds configurados
    Y la tasa de error HTTP debe ser menor al 1 porciento con 100 porciento de checks aprobados
    Y la latencia p95 global y de POST "/api/pizza" debe mantenerse por debajo de 2000 ms

  @load
  Escenario: Prueba de Carga Moderada controlada con rampa 0-3-5-0 VUs durante 35 segundos
    Dado que dispongo del binario Grafana k6 y del target público "https://quickpizza.grafana.com"
    Cuando ejecuto el perfil k6 "load" con rampa moderada de hasta 5 VUs durante 35 segundos sobre "/", "/api/config", "/api/quotes" y "POST /api/pizza"
    Entonces el proceso k6 debe finalizar con código 0 cumpliendo todos los thresholds de carga moderada
    Y la tasa de error HTTP debe ser menor al 1 porciento con al menos 99 porciento de checks aprobados
    Y la latencia p95 global debe ser menor a 2500 ms y la p99 menor a 4000 ms
    Y se debe generar el Dashboard HTML comparativo estilo Grafana con las métricas de la ejecución

