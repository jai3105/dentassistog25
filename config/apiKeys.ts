// It is recommended to load these from environment variables in a real application.
// For this project, we define them here for easy editing as requested by the user.
// 
// PLEASE REPLACE THESE PLACEHOLDER KEYS WITH YOUR ACTUAL GEMINI API KEYS.
// You can get your keys from Google AI Studio.

export const apiKeys = {
  student: 'AIzaSyAmG5eYyUTujtVr0X-pq1S0edimdctIWhM', // Replace with your key for students
  professional: 'AIzaSyCSWg2Wjxs5hQ9OcCCi1VTm0m5dT7CEPB8', // Replace with your key for professionals
  public: 'AIzaSyCdLl0UEqvegRdG4bUEa8zVUKFG4VWeWEg', // Replace with your key for the public
  admin: 'AIzaSyBnYV4AT8ZpeLW6vY8z5PAM7kL0SzStvUE', // Replace with your key for administrators
};

export type ApiKeyRole = keyof typeof apiKeys;