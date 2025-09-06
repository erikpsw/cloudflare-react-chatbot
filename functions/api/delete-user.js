export async function onRequest(context) {
  // Only allow POST requests
  if (context.request.method !== 'POST') {
    return Response.json({
      success: false,
      message: 'Method not allowed'
    }, { status: 405 });
  }

  try {
    // Parse request body
    const { userId } = await context.request.json();

    if (!userId) {
      return Response.json({
        success: false,
        message: 'User ID is required'
      }, { status: 400 });
    }

    // Delete the user from the database
    const query = `DELETE FROM user WHERE user_id = ?`;

    const result = await context.env.DB.prepare(query)
      .bind(userId)
      .run();

    // Check if any rows were affected
    if (result.changes === 0) {
      return Response.json({
        success: false,
        message: 'User not found or already deleted'
      }, { status: 404 });
    }

    return Response.json({
      success: true,
      message: 'User deleted successfully'
    });
    
  } catch (error) {
    console.error('Error deleting user:', error);
    return Response.json({
      success: false,
      message: `Error deleting user: ${error.message}`
    }, { status: 500 });
  }
}
