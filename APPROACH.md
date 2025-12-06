
# Aproximación Inicial

La primera aproximación a la solución del problema era utilizar una red P2P 100% descentralizada buscando redundancia para tener una buena tolerancia y de ese modo escalar horizontalmente de forma significativa, por temas de tiempo y complejidad esta aproximación quedó descartada, pero aun así, algunos elementos fueron rescatados, como la idea de varios workers que calculen y evacuen los jobs de cada archivo dividiéndolo en chunks, es así que quedo esta arquitectura. 

## Arquitectura

![Architecture Diagram](diagram.png)

Esta arquitectura plantea tener una api gateway que tomas los archivos y los segmenta en chunks para crear diferentes jobs controlados por una cola usando BullMQ (redis) esta cola reparte el trabajo a los diferentes jobs que calculan los puntos y cargan la información a la base de datos dejando su ok en la cola que posteriormente lo toma de nuevo la mobility-api para enviar unos eventos a través de socket al cliente para monitorear el envío de datos de forma instantánea. 

Postgres me permite hacer una optimizaciones esenciales para la escalabilidad del sistema como particionar la tabla de agregación por segmentos de semanas además de crear índices y adicionalmente asociar los viajes de la siguiente manera.

Dos viajes se consideran similares si cumplen:

- Misma región
- Fue a la misma hora: para ello se toma la hora y se eliminan los minutos y segundos es decir 10:11:30 == 10:50:45 ambos se reducen a 10.
- La misma semana del año: es decir la semana 2026-W02 que comprende entre el 2026-01-05 y el 2026-01-11.
- La misma Week start similar a la anterior, es el dia lunes de esa semana
- y por último el h3 del punto de origen y destino: depende totalmente de la resolución en la variable de entorno en el caso de resolución de 8 es un hexágono de 0.737 km2 

En pocas palabras deben estar muy cerca y llegar a otro lugar muy cerca la misma semana a la misma” hora, si esto se cumple no se crea otra ruta sino que se agrega a un contador, es decir la misma ruta representa ahora 2 viajes. 

Adicionalmente del cálculo de h3, PostGIS fue de bastante ayuda ya que permite crear índices GIST espaciales sobre los puntos de origen y destino lo que permite búsquedas en complejidad logarítmica O(log n).

## Validación de Escalabilidad

Se validó que la arquitectura es escalable ya que se corrió un benchmark de 10 M de datos genéricos usando 5 workers con 5 concurrencias, la arquitectura resolvió los 10M de entradas en 3 Minutos, puede ser mucho menos si se crean más workers pero mi maquina no da para meterle mas. 

## Dockerizacion 

Todos los servicios estan dockerizados y faciles de levantar con un par de comandos, además de que se puede escalar los nodos sin necesidad de bajar los contenedores usando el comando 


```bash 
docker-compose up -d --scale mobility-worker=4
```


## AWS

Para subir a AWS hay varias formas la más fácil es un EC2 y correr el docker compose y ya estaría arriba la app, pero no es la mejor opción ya que se debe escalar de manera vertical la máquina. 

La segunda opción es dividir la aplicación en servicios especializados, por ejemplo la base de datos es mejor tener una dedicada y no dockerizada de esta manera se puede escalar fácilmente de manera vertical si es necesario pero según mis pruebas no es necesario llegar a ese punto, para la cola de redis se puede usar una ElastiCache con Redis y aprovechar todas sus ventajas, por último los workers se pueden subir a un cluster de kubernetes que se auto escala como sea necesario o tener diferentes ec2 con alertas para levantar nuevos si es necesario. 

![Architecture Diagram AWS](diagramAWS.png)

## Tecnologías usadas

- Nestjs
- Postgres
- PostGIS
- Redis (BullMQ)
- Angular
- h3js
- Leaflet (mapa)


## Trabajo futuro y mejoras

Por el poco tiempo que se dio para la prueba hay varios factores que faltaron y que se puede mejorar en un futuro. 

- Seguridad: actualmente la API está totalmente expuesta sin ningún medio de seguridad o password, fue de las primeras tareas que iba a completar ya que no me lleva más de 10 mins agregar seguridad a una API pero desisti por falta de contexto, al no saber exactamente en qué circunstancias se van a subir los datos, se me hace difícil pensar en un forma de autenticación útil ya que no se si son personas las que van hacer la carga o dispositivos IoT o es una automatización o mil posibles formas lo que hace que sea difícil decidir un método de autenticación acorde.
- Quería hacer un api gateway con un balanceador de carga pero no me quedó tiempo, a pesar de que la mobility-api es bastante liviana, sería bueno tener esta redundancia de tal manera que si una falla este la otra y la disponibilidad sea del 100%. 
- Levantar un cluster de kubernetes que se auto escala me parece el paso siguiente más lógico, en dado caso que el dia de mañana sean más de 100 M de ingresos por minuto y se pueden evacuar rápidamente
- Mejorar el Front: Front no es realmente mi fuerte, aún así me defiendo, pero estoy seguro que una persona que se dedica al front puede hacer un muy mejor trabajo.
- Por último se puede pensar en una arquitectura multi nube con las recientes caídas de AWS y posteriormente de cloudflare es nuestro deber como desarrolladores empezar a pensar en cómo podemos migrar rápidamente toda nuestra infraestructura a otro proveedor.
