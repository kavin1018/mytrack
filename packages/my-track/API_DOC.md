# API Documentation

Development - BASEURL: http://localhost:3000

Staging - BASEURL: https://tst-apps.mmhe.com.my/my-app

# Authorization

### Using Cookie

By default, server will set cookie to the authorized session at the response headers. There is not need to pass authentication token manually. This is useful for web application.

### Using Bearer Token

Secondary authentication method can be used when cookie feature is not available(e.g. Mobile app). Token can be manually inserted into the header with key 'Authorization'.
