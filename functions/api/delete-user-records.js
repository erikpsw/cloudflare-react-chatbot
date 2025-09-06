export async function onRequest(context) {
  // Only allow DELETE requests
  if (context.request.method !== 'DELETE') {
    return Response.json({ 
      success: false, 
      message: "Method not allowed" 
    }, { status: 405 });
  }

  try {
    // Parse request body to get the userId
    const { userId } = await context.request.json();
    
    if (!userId) {
      return Response.json({ 
        success: false, 
        message: "User ID required" 
      }, { status: 400 });
    }

    // First, count how many records will be deleted
    const { results: countResult } = await context.env.DB.prepare(
      'SELECT COUNT(*) as count FROM Usage WHERE Id = ?'
    )
    .bind(userId)
    .all();

    // Delete all records for this user ID
    const { success, results } = await context.env.DB.prepare(
      'DELETE FROM Usage WHERE Id = ?'
    )
    .bind(userId)
    .run();

    if (!success) {
      throw new Error('Database operation failed');
    }

    return Response.json({ 
      success: true, 
      message: `Successfully deleted ${countResult[0].count} records for user ${userId}`,
      deletedCount: countResult[0].count
    });
  } catch (error) {
    console.error('Database error:', error);
    return Response.json({ 
      success: false, 
      message: "Error deleting records: " + error.message 
    }, { status: 500 });
  }
}
