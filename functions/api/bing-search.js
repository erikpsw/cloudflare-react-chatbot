import axios from 'axios';
import * as cheerio from 'cheerio';

const Header = {
    bing_headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5',
        'Referer': 'https://cn.bing.com/',
        'DNT': '1',
        'Upgrade-Insecure-Requests': '1'
    }
};

export async function onRequest(context) {
    const { request } = context;
    
    // 处理CORS
    const corsHeaders = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
    };

    // 处理OPTIONS请求
    if (request.method === 'OPTIONS') {
        return new Response(null, {
            status: 200,
            headers: corsHeaders
        });
    }

    try {
        const url = new URL(request.url);
        const query = url.searchParams.get('q');
        const maxResults = parseInt(url.searchParams.get('maxResults') || '5');
        const page = parseInt(url.searchParams.get('page') || '0');

        if (!query) {
            return new Response(JSON.stringify({ 
                error: 'Missing query parameter' 
            }), {
                status: 400,
                headers: {
                    'Content-Type': 'application/json',
                    ...corsHeaders
                }
            });
        }

        console.log(`[*] Searching Bing for: ${query}`);

        const searchUrl = `https://cn.bing.com/search?q=${encodeURIComponent(query)}&first=${(page * 10) + 1}`;
        // console.log(`[*] Requesting: ${searchUrl}`);

        const response = await axios.get(searchUrl, {
            headers: Header.bing_headers,
            timeout: 15000,
            validateStatus: false
        });

        if (response.status !== 200) {
            throw new Error(`Bing search failed with status: ${response.status}`);
        }

        const $ = cheerio.load(response.data);
        const results = [];

        $('#b_results > .b_algo').each((idx, element) => {
            if (results.length >= maxResults) return false; // 限制结果数量

            const result = {};
            const $element = $(element);
            
            // 提取链接信息
            const titleLink = $element.find('h2 a').first();
            if (titleLink.length > 0) {
                result.title = titleLink.text().trim() || '';
                result.url = titleLink.attr('href') || '';
            }

            // 提取来源信息
            const sourceElement = $element.find('.b_attribution cite, .b_attribution a');
            result.source = sourceElement.text().trim() || '';

            // 提取描述
            const descElement = $element.find('.b_caption p, .b_snippet');
            result.description = descElement.text().trim() || '';

            // 添加时间戳
            result.time = new Date().toLocaleString('zh-CN', {
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                hour12: false
            }).replace(/\//g, '-');

            if (result.url && result.title) {
                results.push(result);
            }
        });

        console.log(`[*] Found ${results.length} results`);

        return new Response(JSON.stringify({
            success: true,
            query: query,
            results: results,
            total: results.length
        }), {
            status: 200,
            headers: {
                'Content-Type': 'application/json',
                ...corsHeaders
            }
        });

    } catch (error) {
        console.error(`[x] Search error: ${error.message}`);
        
        return new Response(JSON.stringify({
            success: false,
            error: error.message,
            results: []
        }), {
            status: 500,
            headers: {
                'Content-Type': 'application/json',
                ...corsHeaders
            }
        });
    }
}
