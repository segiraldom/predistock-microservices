<?php

return [

    'paths' => ['api/*'],

    'allowed_methods' => ['*'],

    'allowed_origins' => ['*'],

    'allowed_origins_patterns' => [],

    'allowed_headers' => ['*'],

    // Cabeceras que el navegador puede leer: el total de las listas paginadas de existencias.
    'exposed_headers' => ['X-Total-Count'],

    'max_age' => 0,

    'supports_credentials' => false,

];
