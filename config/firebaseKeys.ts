// Firebase API keys per app section/role
// These are provided by the user and stored for use by future Firebase integration.

export const firebaseApiKeys = {
  public: 'AIzaSyCdLl0UEqvegRdG4bUEa8zVUKFG4VWeWEg',
  student: 'AIzaSyAmG5eYyUTujtVr0X-pq1S0edimdctIWhM',
  professional: 'AIzaSyCSWg2Wjxs5hQ9OcCCi1VTm0m5dT7CEPB8',
  admin: 'AIzaSyBnYV4AT8ZpeLW6vY8z5PAM7kL0SzStvUE',
} as const;

export type FirebaseRole = keyof typeof firebaseApiKeys;


