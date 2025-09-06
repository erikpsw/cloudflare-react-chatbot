export async function onRequest(context) {
  try {
    const url = new URL(context.request.url);
    const userId = url.searchParams.get('userId');
    
    if (!userId) {
      return Response.json({ 
        success: false, 
        message: "User ID required" 
      }, { status: 400 });
    }

    const result = await context.env.DB.prepare(
      "SELECT tokens, hourly_requests, last_request_time FROM user WHERE user_id = ?"
    )
    .bind(userId)
    .first();
    
    if (!result) {
      return Response.json({ 
        success: false, 
        message: "User not found" 
      }, { status: 404 });
    }

    return Response.json({ 
      success: true, 
      data: result
    });
  } catch (error) {
    console.error('Database error:', error);
    return Response.json({ 
      success: false, 
      message: "Error fetching token data: " + error.message 
    }, { status: 500 });
  }
}
