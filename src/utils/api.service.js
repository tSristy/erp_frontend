const BASE_URL = typeof window !== 'undefined' 
  ? "/api/proxy" 
  : (process.env.NEXT_PUBLIC_ERP_API_BASE_URL || process.env.ERP_API_BASE_URL || "http://localhost:8080");

function buildQuery(params = {}) {
  const searchParams = new URLSearchParams()

  Object.entries(params).forEach(([key, value]) => {
    if (
      value !== undefined &&
      value !== null
    ) {
      searchParams.append(key, String(value))
    }
  })

  return searchParams.toString()
}

function sleep(ms) {
  return new Promise(resolve =>
    setTimeout(resolve, ms)
  )
}

async function request(config) {

  const {
    endpoint,
    method = 'GET',
    data,
    params = {},
    pagination,
    sorting,
    token,
    headers = {},
    timeout = 15000,
    retries = 0,
    signal,
    silent = false
  } = config

  const queryParams = {
    ...params,

    ...(pagination?.page && {
      page: pagination.page
    }),

    ...(pagination?.limit && {
      limit: pagination.limit
    }),

    ...(sorting?.sortBy && {
      sortBy: sorting.sortBy
    }),

    ...(sorting?.sortOrder && {
      sortOrder: sorting.sortOrder
    })
  }

  const queryString =
    buildQuery(queryParams)

  const url =
    `${BASE_URL}${endpoint}` +
    (queryString ? `?${queryString}` : '')

  const controller = new AbortController()

  const timeoutId = setTimeout(() => {
    controller.abort()
  }, timeout)

  try {

    for (
      let attempt = 0;
      attempt <= retries;
      attempt++
    ) {

      try {

        const response = await fetch(url, {
          method,

          headers: {
            'Content-Type':
              'application/json',

            ...(token && {
              Authorization:
                `Bearer ${token}`
            }),

            ...headers
          },

          body:
            method !== 'GET' &&
            method !== 'DELETE'
              ? JSON.stringify(data)
              : undefined,

          signal:
            signal || controller.signal
        })

        clearTimeout(timeoutId)

        const contentType =
          response.headers.get(
            'content-type'
          )

        const isJson =
          contentType?.includes(
            'application/json'
          )

        let result;
        let parseFailed = false;
        try {
          result = isJson
            ? await response.json()
            : await response.text();
        } catch (parseError) {
          console.error(`[API Parse Error] ${method} ${url}`, parseError);
          parseFailed = true;
          result = { message: parseError?.message || 'Invalid JSON response from server' };
        }

        if (!response.ok || parseFailed) {
          if (!silent) {
            console.error(`[API Error] ${method} ${url} - Status: ${response.status}`, result);
          }
          
          if (response.status === 401 && typeof window !== 'undefined') {
            window.location.href = '/';
          }
          
          let errorMsg = result?.message || 'Request failed';
          if (!result?.message && result?.error) {
            errorMsg = typeof result.error === 'string' ? result.error : (result.error.message || errorMsg);
          }

          return {
            success: false,
            status: response.status,
            message: errorMsg,
            error: result
          }
        }

        return {
          success: true,

          status: response.status,

          message: result?.message,

          data:
            result?.data ??
            result,

          meta: result?.meta
        }

      } catch (error) {

        const isLastAttempt =
          attempt === retries

        if (isLastAttempt) {
          throw error
        }

        await sleep(
          1000 * (attempt + 1)
        )
      }
    }

    throw new Error('Unknown error')

  } catch (error) {

    clearTimeout(timeoutId)

    if (
      error.name === 'AbortError'
    ) {
      return {
        success: false,

        status: 408,

        message: 'Request timeout'
      }
    }

    return {
      success: false,

      status: 500,

      message:
        error?.message ||
        'Internal server error',

      error
    }
  }
}

export const api = {

  get(endpoint, config = {}) {
    return request({
      endpoint,
      method: 'GET',
      ...config
    })
  },

  post(
    endpoint,
    data = {},
    config = {}
  ) {
    return request({
      endpoint,
      method: 'POST',
      data,
      ...config
    })
  },

  put(
    endpoint,
    data = {},
    config = {}
  ) {
    return request({
      endpoint,
      method: 'PUT',
      data,
      ...config
    })
  },

  patch(
    endpoint,
    data = {},
    config = {}
  ) {
    return request({
      endpoint,
      method: 'PATCH',
      data,
      ...config
    })
  },

  delete(endpoint, config = {}) {
    return request({
      endpoint,
      method: 'DELETE',
      ...config
    })
  }
}


/*
import { api } from '../utils/api.service'

// GET
const users = await api.get('/api/v1/users', {
  pagination: {
    page: 1,
    limit: 10
  },

  sorting: {
    sortBy: 'createdAt',
    sortOrder: 'desc'
  },

  params: {
    role: 'admin'
  }
})

// POST
await api.post(
  '/api/v1/users',
  {
    name: 'John'
  },
  {
    token: accessToken
  }
)

// UPDATE
await api.put(
  '/api/v1/users/1',
  {
    name: 'Updated'
  },
  {
    token: accessToken
  }
)

// DELETE
await api.delete(
  '/api/v1/users/1',
  {
    token: accessToken
  }
)
*/