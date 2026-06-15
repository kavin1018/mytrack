export enum StatusCodes {
    OK = 200,  //Most of the read actions will be answered with a 200 OK status.
    CREATED = 201, //if you created the element because that is your behaviour
    BAD_REQUEST = 400, //Malformed syntax or a bad query is strange but possible
    UNAUTHORIZED = 401, //Authentication failure
    FORBIDDEN = 403, //Authorization failure or invalid Application ID
    NOT_FOUND = 404, //If you don't want to create elements 
    INTERNAL_SERVER_ERROR = 500,
    INVALID_PARAMS = 400,
    INVALID_REQUEST = 400,
    PENDING_PHONE_VERIFICATION = 403,
    PENDING_EMAIL_VERIFICATION = 403,
    PERMISSION_FORBIDDEN = 403,
    REQUIRE_FORCE = 409,
    TOO_MANY_REQUEST = 429,
    SERVER_ERROR = 500,
    SERVICE_UNAVAILABLE = 503,
    DUPLICATE = 403,
    NOT_ALLOWED = 405,
    CONFLICT = 409, //can be possible in complex systems.
    UN_PROCESSIBLE = 422, //It helps to distinguish between a "Bad request" (e.g. malformed XML/JSON) and invalid field values
    ACCEPTED = 202, //This code tells the client that the request was valid, but its processing will finish sometime in the future.
    SEE_OTHER = 303, //Like the 202 code but using a Location header field in response to informing the client about the location of the created resource or an endpoint that lets the client check for the status of the creation process. 
    PARTIAL_CONTENT = 206, //This code is useful for lists of content that are too big to be delivered in one response.
    MULTIPLE_CHOICES = 300, //This redirect is used if there are multiple representations for one resource and the client (or its user) has to choose one of them.
    PERMANENT_REDIRECT = 308, //This tells the client to use another URL to access the resource and not use the current URL anymore.
    NOT_MODIFIED = 304, //Is used like 200 but without a body, so the client will be redirected to its locally cached representation from a previous read.
    TEMPORARY_REDIRECT = 307,  //When the URL to a resource could change in the future, and the client should always ask the current URL before accessing the real one.
    NO_CONTENT = 204, //
    UNKNOWN_ERROR = 500,
  }

/*
  CREATE
  200 OK
  201 Created 
  202 Accepted 
  303 See Other

  READ
  200 OK
  206 Partial Content 
  300 Multiple Choices
  308 Permanent Redirect 
  304 Not Modified
  307 Temporary Redirect

  UPDATE
  200 OK 
  204 No Content
  202 Accepted

  DELETE
  200 OK
  204 No Content 
  202 Accepted

Wrong URL
  404 Not Found 
  405 Method Not Allowed
  501 Not Implemented
  406 Not Acceptable 
  410 Gone
  414 Request-URI Too Long 
  308 Permanent Redirect 
  307 Temporary Redirect

No Permissions
  401 Unauthorized
  403 Forbidden
  404 Not Found  
*/