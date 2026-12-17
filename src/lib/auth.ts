import { betterAuth } from 'better-auth'
import { tanstackStartCookies } from 'better-auth/tanstack-start'
import { pool } from './db'

export const auth = betterAuth({
  database: pool,
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 6,
  },
  user: {
    additionalFields: {
      department: {
        type: 'string',
        required: false,
        defaultValue: 'General',
      },
      designation: {
        type: 'string',
        required: false,
        defaultValue: 'Team Member',
      },
      bio: {
        type: 'string',
        required: false,
        defaultValue: '',
      },
    },
  },
  plugins: [tanstackStartCookies()],
})
