export async function onRequest(context) {
  try {
    const url = new URL(context.request.url);
    const search = url.searchParams.get('search') || '';
    const page = parseInt(url.searchParams.get('page') || '0');
    const perPage = parseInt(url.searchParams.get('perPage') || '10');
    const offset = page * perPage;

    let query, countQuery, params;
    
    if (search) {
      query = `
        SELECT user_id, email, name, tokens 
        FROM user 
        WHERE email LIKE ? 
        ORDER BY time DESC 
        LIMIT ? OFFSET ?
      `;
      countQuery = 'SELECT COUNT(*) as total FROM user WHERE email LIKE ?';
      params = [`%${search}%`, perPage, offset];
      
      const { results: users } = await context.env.DB.prepare(query)
        .bind(...params)
        .all();
      
      const { results: countResult } = await context.env.DB.prepare(countQuery)
        .bind(`%${search}%`)
        .all();

      const formattedUsers = users.map(user => ({
        user_id: user.user_id,
        email: user.email,
        name: user.name,
        app_metadata: { tokens: user.tokens }
      }));

      return Response.json({ 
        users: formattedUsers,
        total: countResult[0].total
      });
    } else {
      query = `
        SELECT user_id, email, name, tokens, hourly_requests
        FROM user 
        ORDER BY time DESC 
        LIMIT ? OFFSET ?
      `;
      countQuery = 'SELECT COUNT(*) as total FROM user';
      
      const { results: users } = await context.env.DB.prepare(query)
        .bind(perPage, offset)
        .all();

      const { results: countResult } = await context.env.DB.prepare(countQuery)
        .all();

      const formattedUsers = users.map(user => ({
        user_id: user.user_id,
        email: user.email,
        name: user.name,
        app_metadata: { tokens: user.tokens },
        hourly_requests: user.hourly_requests
      }));

      return Response.json({ 
        users: formattedUsers,
        total: countResult[0].total
      });
    }
  } catch (error) {
    console.error('Database error:', error);
    return Response.json({ 
      success: false, 
      message: "Error fetching users: " + error.message 
    }, { status: 500 });
  }
}

