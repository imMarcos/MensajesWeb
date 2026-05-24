import { soqlQuery } from './_sf.js'

export const handler = async (event) => {
  if (event.httpMethod !== 'GET') return { statusCode: 405, body: 'Method Not Allowed' }

  try {
    const data = await soqlQuery(
      `SELECT Id, Name, MensajeEvento__c, CreatedDate
       FROM Contact
       WHERE MensajeEvento__c != null AND MensajeEvento__c != ''
       ORDER BY CreatedDate DESC
       LIMIT 200`
    )

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data.records),
    }
  } catch (err) {
    console.error('mensajes error:', err.message)
    return { statusCode: 500, body: JSON.stringify({ error: err.message }) }
  }
}
