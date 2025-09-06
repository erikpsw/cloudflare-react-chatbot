export async function onRequest(context) {
  try {
    const { tokens, userId, userData } = await context.request.json();

    if (!userId || tokens === undefined) {
      return Response.json({ 
        success: false, 
        message: "User ID and tokens are required" 
      }, { status: 400 });
    }

    // Check if user exists
    const existingUser = await context.env.DB.prepare(
      'SELECT user_id FROM user WHERE user_id = ?'
    )
    .bind(userId)
    .first();

    if (existingUser) {
      // Update existing user
      await context.env.DB.prepare(
        'UPDATE user SET tokens = ? WHERE user_id = ?'
      )
      .bind(tokens, userId)
      .run();
    } else if (userData) {
      // Insert new user
      await context.env.DB.prepare(
        'INSERT INTO user (user_id, name, email, tokens) VALUES (?, ?, ?, ?)'
      )
      .bind(userId, userData.name, userData.email, tokens)
      .run();
    }

    return Response.json({ 
      success: true, 
      message: "Tokens updated successfully",
      tokens: tokens
    });
  } catch (error) {
    return Response.json({ 
      success: false, 
      message: "Error updating tokens: " + error.message 
    }, { status: 500 });
  }
}
