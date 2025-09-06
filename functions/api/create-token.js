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
    const { token, tokens, name } = await context.request.json();

    if (!token || !token.startsWith('sk-') || !tokens) {
      return Response.json({
        success: false,
        message: 'Invalid request parameters. Token must start with "sk-" and tokens amount must be provided.'
      }, { status: 400 });
    }

    const timestamp = new Date().toISOString();
    

    // Create a new user with the provided name, empty email, and initial token balance
    const query = `
      INSERT INTO user (user_id, email, name, tokens, time)
      VALUES (?, ?, ?, ?, ?)
    `;

    // Use the provided name or default to the token if name is not provided
    const tokenName = name?.trim();
    
    await context.env.DB.prepare(query)
      .bind(token, `${tokenName}@example.com`, tokenName, tokens, timestamp)
      .run();

    return Response.json({
      success: true,
      message: 'Token created successfully',
      user: {
        name: tokenName,
        token,
        tokens
      }
    });
    
  } catch (error) {
    console.error('Error creating token:', error);
    return Response.json({
      success: false,
      message: `Error creating token: ${error.message}`
    }, { status: 500 });
  }
}
