# language: es
@web @comercios
Característica: Página pública de adhesión de comercios B2B
  Como responsable de un comercio interesado en sumarse a SportClub
  Quiero inspeccionar el formulario público de contacto en /comercios/
  Para comprobar la disponibilidad de sus campos y controles en modo solo lectura

  Escenario: Inspeccionar el formulario público de adhesión en /comercios/ sin enviar datos
    Dado que ingreso a la página pública de adhesión de comercios
    Cuando desplazo hasta el formulario de contacto comercial
    Entonces el formulario debe ser visible con al menos 4 campos editables sin realizar envío
    Y debe incluir un campo de correo electrónico, al menos 1 campo obligatorio y un botón de acción visible

