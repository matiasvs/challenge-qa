# language: es
@web @planes
Característica: Comparador comercial de planes en la landing pública de SportClub
  Como futuro socio que evalúa membresías en sportclub.com.ar
  Quiero comparar los planes en modalidad Mensual y Anual
  Para confirmar precios vigentes y enlaces de contratación sin ejecutar pagos

  Antecedentes:
    Dado que abro la landing pública de SportClub

  @smoke
  Escenario: Visualizar los planes mensuales y sus enlaces de checkout
    Cuando desplazo hasta el comparador comercial de planes
    Entonces debo visualizar los planes "PLAN PLUS", "PLAN FLEX" y "PLAN TOTAL"
    Y el enlace de checkout del Plan Total mensual debe apuntar a "checkout.sportclub.com.ar/paso2/promocion-plan-total-mensual-ecommerce"

  Escenario: Alternar a modalidad Anual y habilitar el link de 6 cuotas fijas solo en Plus y Total
    Cuando desplazo hasta el comparador comercial de planes
    Y cambio el selector de facturación a modalidad "Anual"
    Entonces el precio anual visible del Plan Plus debe incluir "1.080.000"
    Y el enlace de checkout anual en una cuota del Plan Total debe apuntar a "checkout.sportclub.com.ar/paso2/promocion-plan-total-anual-ecommerce-1-cuota"
    Y debe habilitarse el enlace de 6 cuotas fijas hacia "pagar.sportclub.com.ar/paso2/promocion-plan-total-anual-6-cuotas-ecommerce"
    Y el Plan Flex anual no debe exponer enlace de 6 cuotas fijas hacia "pagar.sportclub.com.ar/paso2/promocion-flex-anual-6-cuotas"

