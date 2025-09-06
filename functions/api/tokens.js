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

    const { results } = await context.env.DB.prepare(
      'SELECT tokens FROM user WHERE user_id = ?'
    )
    .bind(userId)
    .all();

    return Response.json({ 
      success: true, 
      tokens: results[0]?.tokens || null
    });
  } catch (error) {
    console.error('Database error:', error);
    return Response.json({ 
      success: false, 
      message: "Error fetching tokens: " + error.message 
    }, { status: 500 });
  }
}
