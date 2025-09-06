export async function onRequest(context) {
  try {
    const url = new URL(context.request.url);
    const userId = url.searchParams.get('userId');
    const page = parseInt(url.searchParams.get('page') || '1');
    const limit = parseInt(url.searchParams.get('limit') || '5');
    
    if (!userId) {
      return Response.json({ 
        success: false, 
        message: "User ID required" 
      }, { status: 400 });
    }

    // Verify if this user ID exists and has permission to view usage
    const userCheck = await context.env.DB.prepare(
      "SELECT user_id FROM user WHERE user_id = ?"
    )
    .bind(userId)
    .first();
    
    if (!userCheck) {
      return Response.json({ 
        success: false, 
        message: "User not found" 
      }, { status: 404 });
    }

    const offset = (page - 1) * limit;
    
    // Fetch usage data from the database
    const usageData = await context.env.DB.prepare(
      `SELECT Time, Model, Tokens, Text, Input, Output
       FROM Usage 
       WHERE Id = ? 
       ORDER BY Time DESC 
       LIMIT ? OFFSET ?`
    )
    .bind(userId, limit, offset)
    .all();
    
    return Response.json({ 
      success: true, 
      data: usageData.results || [],
      pagination: {
        page,
        limit,
        total: usageData.results?.length || 0
      }
    });
  } catch (error) {
    console.error('Database error:', error);
    return Response.json({ 
      success: false, 
      message: "Error fetching usage data: " + error.message 
    }, { status: 500 });
  }
}
