export async function onRequest(context) {
  try {
    const url = new URL(context.request.url);
    const page = parseInt(url.searchParams.get('page') || '1');
    const limit = parseInt(url.searchParams.get('limit') || '20');
    const offset = (page - 1) * limit;

    // Get usage data with user Id joined from Users table
    const { results } = await context.env.DB.prepare(`
      SELECT 
        Id,
        Text, 
        FullText,
        Model, 
        Tokens, 
        Time,
        Input,
        Output
      FROM Usage
      ORDER BY Time DESC
      LIMIT ? OFFSET ?
    `)
    .bind(limit, offset)
    .all();
    
    // Get total count
    const { results: countResult } = await context.env.DB.prepare(
      'SELECT COUNT(*) as total FROM Usage'
    )
    .all();

    return Response.json({ 
      success: true, 
      data: results,
      total: countResult[0].total,
      currentPage: page,
      limit
    });
  } catch (error) {
    console.error('Database error:', error);
    return Response.json({ 
      success: false, 
      message: "Error fetching all usage data: " + error.message 
    }, { status: 500 });
  }
}
