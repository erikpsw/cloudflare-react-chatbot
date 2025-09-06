// Bing Search Client - 使用 Cloudflare Function

// Bing Search Client - 使用 Cloudflare Function
class Bing {
    constructor(query, start, end, isLocal = true) {
        this.query = query;
        this.start = start;
        this.end = end;
        this.result = null;
        this.isLocal = isLocal;
    }

    async search(timeInterval = 2) {
        // console.log("[*] Using Bing Engine via Cloudflare Function");

        try {
            const results = [];
            
            // 计算需要搜索的页面数
            const totalPages = this.end - this.start + 1;
            
            for (let pageOffset = 0; pageOffset < totalPages; pageOffset++) {
                const currentPage = this.start + pageOffset;
                
                // 构建请求URL
                const searchUrl = `/api/bing-search?q=${encodeURIComponent(this.query)}&page=${currentPage}&maxResults=10`;
                // console.log(`[*] Requesting page ${currentPage}: ${searchUrl}`);
                
                try {
                    const response = await fetch(searchUrl, {
                        method: 'GET',
                        headers: {
                            'Content-Type': 'application/json'
                        }
                    });
                    
                    if (!response.ok) {
                        throw new Error(`HTTP error! status: ${response.status}`);
                    }
                    
                    const data = await response.json();
                    
                    if (data.success && data.results) {
                        // 将结果格式化为原来的格式
                        const formattedResults = data.results.map(result => ({
                            title: result.title,
                            url: result.url,
                            source: result.source,
                            discription: result.description, // 保持原来的拼写
                            time: result.time
                        }));
                        
                        results.push(...formattedResults);
                    } else {
                        console.log(`[x] No results for page ${currentPage}: ${data.error || 'Unknown error'}`);
                    }
                    
                } catch (pageError) {
                    console.error(`[x] Error fetching page ${currentPage}:`, pageError.message);
                    // 继续处理下一页，不中断整个搜索
                }
                
                // 如果不是最后一页，等待指定的时间间隔
                if (pageOffset < totalPages - 1) {
                    await new Promise(resolve => setTimeout(resolve, timeInterval * 1000));
                }
            }

            if (results.length === 0) {
                console.log("[x] No results found across all pages");
                this.result = [];
                return [];
            }
            
            this.result = results;
            console.log(`[*] Total results found: ${results.length}`);

        } catch (error) {
            console.log(`[x] Search error: ${error.message}`);
            this.result = [];
            throw error;
        }
    }

    getResult() {
        return this.result;
    }
}

export default Bing;
