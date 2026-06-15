import { Knex } from 'knex';


export interface KnexConfig {
  client: string;
  debug: boolean;
  useNullAsDefault: boolean;
  connection: {
    server: string;
    user: string;
    password: string;
    database: string;
    options: {
      encrypt: boolean;
      enableArithAbort: boolean;
      trustedConnection: boolean;
      trustServerCertificate: boolean;
    };
  };
  pool?: {
    min?: number;
    max?: number;
  };
  migrations: {
    directory: string;
  };
  seeds: {
    directory: string;
  };
}

const knexConfig: { [key: string]: KnexConfig } = {
  development_db1: {
    client: 'mssql',
    debug: false,
    useNullAsDefault: true,
    connection: {
      server: process.env.DB_SERVER,//'localhost',//process.env.DB_HOST,
      user: process.env.DB_USER,//'sa',//process.env.DB_USERNAME,
      password: process.env.DB_PASSWORD,//'root',//process.env.DB_PASSWORD,
      database: process.env.DB_NAME,//'epms',//process.env.DB_DATABASE,
      options: {
        encrypt: true, // Enable encryption
        enableArithAbort: true, // Required for some SQL Server versions
        trustedConnection: true,
        trustServerCertificate: true
      }
    },
    pool: {
      min: 5,
      max: 15
    },
    migrations: {
      directory: './migrations/db1'
    },
    seeds: {
      directory: './seeds/db1'
    }
  },
  development_db2: {
    client: 'mssql',
    debug: false,
    useNullAsDefault: true,
    connection: {
      server: process.env.COMMON_DB_SERVER || '',
      user: process.env.COMMON_DB_USER || '',
      password: process.env.COMMON_DB_PASSWORD || '',
      database: process.env.COMMON_DB_NAME || '',
      options: {
        encrypt: true, // Enable encryption
        enableArithAbort: true, // Required for some SQL Server versions
        trustedConnection: true,
        trustServerCertificate: true
      }
    },
    migrations: {
      directory: './migrations/db3'
    },
    seeds: {
      directory: './seeds/db3'
    }
  },
  development_db3: {
    client: 'mssql',
    debug: false,
    useNullAsDefault: true,
    connection: {
      server: process.env.ETRACK_DB_SERVER || '',
      user: process.env.ETRACK_DB_USER || '',
      password: process.env.ETRACK_DB_PASSWORD || '',
      database: process.env.ETRACK_DB_NAME || 'eTrack',
      options: {
        encrypt: true, // Enable encryption
        enableArithAbort: true, // Required for some SQL Server versions
        trustedConnection: true,
        trustServerCertificate: true
      }
    },
    migrations: {
      directory: './migrations/db3'
    },
    seeds: {
      directory: './seeds/db3'
    }
  },
  development_db4: {
    client: 'mssql',
    debug: false,
    useNullAsDefault: true,
    connection: {
      server: process.env.SMARTTIME_DB_SERVER || '',
      user: process.env.SMARTTIME_DB_USER || '',
      password: process.env.SMARTTIME_DB_PASSWORD || '',
      database: process.env.SMARTTIME_DB_NAME || '',
      options: {
        encrypt: true, // Enable encryption
        enableArithAbort: true, // Required for some SQL Server versions
        trustedConnection: true,
        trustServerCertificate: true
      }
    },
    pool: {
      min: 2,
      max: 5
    },
    migrations: {
      directory: './migrations/db3'
    },
    seeds: {
      directory: './seeds/db3'
    }
  },
  development_db5: {
    client: 'mssql',
    debug: false,
    useNullAsDefault: true,
    connection: {
      server: process.env.TRAVEL_DB_SERVER || '',
      user: process.env.TRAVEL_DB_USER || '',
      password: process.env.TRAVEL_DB_PASSWORD || '',
      database: process.env.TRAVEL_DB_NAME || '',
      options: {
        encrypt: true, // Enable encryption
        enableArithAbort: true, // Required for some SQL Server versions
        trustedConnection: true,
        trustServerCertificate: true
      }
    },
    migrations: {
      directory: './migrations/db3'
    },
    seeds: {
      directory: './seeds/db3'
    }
  },
  development_db6: {
    client: 'mssql',
    debug: false,
    useNullAsDefault: true,
    connection: {
      server: process.env.TRAVEL_2_SERVER || '',
      user: process.env.TRAVEL_2_USER || '',
      password: process.env.TRAVEL_2_PASSWORD || '',
      database: process.env.TRAVEL_2_NAME || '',
      options: {
        encrypt: true, // Enable encryption
        enableArithAbort: true, // Required for some SQL Server versions
        trustedConnection: true,
        trustServerCertificate: true
      }
    },
    migrations: {
      directory: './migrations/db3'
    },
    seeds: {
      directory: './seeds/db3'
    }
  },
  development_db7: {
    client: 'mssql',
    debug: false,
    useNullAsDefault: true,
    connection: {
      server: process.env.ELEAVE_DB_SERVER || '',
      user: process.env.ELEAVE_DB_USER || '',
      password: process.env.ELEAVE_DB_PASSWORD || '',
      database: process.env.ELEAVE_DB_NAME || '',
      options: {
        encrypt: true, // Enable encryption
        enableArithAbort: true, // Required for some SQL Server versions
        trustedConnection: true,
        trustServerCertificate: true
      }
    },
    migrations: {
      directory: './migrations/db3'
    },
    seeds: {
      directory: './seeds/db3'
    }
  },
  development_db8: {
    client: 'mssql',
    debug: false,
    useNullAsDefault: true,
    connection: {
      server: process.env.MYTASK_DB_SERVER || '',
      user: process.env.MYTASK_DB_USER || '',
      password: process.env.MYTASK_DB_PASSWORD || '',
      database: process.env.MYTASK_DB_NAME || '',
      options: {
        encrypt: true, // Enable encryption
        enableArithAbort: true, // Required for some SQL Server versions
        trustedConnection: true,
        trustServerCertificate: true
      }
    },
    migrations: {
      directory: './migrations/db3'
    },
    seeds: {
      directory: './seeds/db3'
    }
  },
  development_db9: {
    client: 'mssql',
    debug: false,
    useNullAsDefault: true,
    connection: {
      server: process.env.MYTIMESHEET_DB_SERVER || '',
      user: process.env.MYTIMESHEET_DB_USER || '',
      password: process.env.MYTIMESHEET_DB_PASSWORD || '',
      database: process.env.MYTIMESHEET_DB_NAME || '',
      options: {
        encrypt: true, // Enable encryption
        enableArithAbort: true, // Required for some SQL Server versions
        trustedConnection: true,
        trustServerCertificate: true
      }
    },
    migrations: {
      directory: './migrations/db3'
    },
    seeds: {
      directory: './seeds/db3'
    }
  },
};

export default knexConfig;