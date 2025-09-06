export async function onRequest(context) {
  try {
    const url = new URL(context.request.url);
    const id = url.searchParams.get('id');
    
    if (!id) {
      return Response.json({ 
        success: false, 
        message: "ID parameter required" 
      }, { status: 400 });
    }

    // Query to count records for the specified ID
    const { results: countResult } = await context.env.DB.prepare(
      'SELECT COUNT(*) as count FROM Usage WHERE Id = ?'
    )
    .bind(id)
    .all();

    return Response.json({ 
      success: true, 
      count: countResult[0].count,
      id: id
    });
  } catch (error) {
    console.error('Database error:', error);
    return Response.json({ 
      success: false, 
      message: "Error fetching count data: " + error.message 
    }, { status: 500 });
  }
}
