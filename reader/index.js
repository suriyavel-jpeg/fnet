const papers = new Map(Object.entries({
  "2008": [
    "https://www.aapt.org/Programs/contests/upload/olympiad_2008_fnet_ma.pdf",
    80442,
    "2d54f313004ad54b50c8a968b1ca58d96fe39e1911468a5a5b11d5f13416b2ae"
  ],
  "2009": [
    "https://www.aapt.org/physicsteam/2010/upload/2009_F-ma.pdf",
    78284,
    "030e4e24363784fc12a4308556800a7ff5e530ca194617548ab4262976a81d87"
  ],
  "2010": [
    "https://www.aapt.org/physicsteam/2010/upload/2010_Fma.pdf",
    140595,
    "52998543393dc1b98b2bee397fd3ed44f0a4b30febd6a177f078444d3e9b2e1d"
  ],
  "2011": [
    "https://www.aapt.org/physicsteam/2012/upload/WebAssign-exam1-2011-1-4.pdf",
    121755,
    "7a37795ce3d86deb833629aefa0eb1e683f6efc6f2e81383ff85b86e7765296f"
  ],
  "2012": [
    "https://www.aapt.org/physicsteam/2013/upload/exam1-2012-unlocked.pdf",
    115854,
    "8d9ab150b77f61111057d758c13613259026e94376265867a6cc1f6498425407"
  ],
  "2013": [
    "https://www.aapt.org/physicsteam/2014/upload/exam1-2013-1-6-unlocked.pdf",
    196776,
    "ccd8991e7e388a9b1cb3f9bb1510e8a4626a86fd3b751db1d7decac317f46eaa"
  ],
  "2014": [
    "https://www.aapt.org/physicsteam/2015/upload/exam1-2014-2-2.pdf",
    199888,
    "1d99a1c1d7a628de31c4e2064e17cd87cc7acedc72a7a5296211fbda070b300d"
  ],
  "2015": [
    "https://www.aapt.org/physicsteam/2015/upload/exam1-2015-1-8.pdf",
    169710,
    "f36e110605cc42e88beda37b3dc4fbd5893094071118beba7c54cbdf5e892836"
  ],
  "2016": [
    "https://www.aapt.org/physicsteam/2016/upload/exam1-2016-3-1-2.pdf",
    145105,
    "b0e816275baec8b1436c4dc01d31772bac4ca5180473dfb436a7c3f69cfdd2dd"
  ],
  "2017": [
    "https://www.aapt.org/physicsteam/2018/upload/2017-Fma-exam.pdf",
    176371,
    "600b795b7d4310524b19c30b72ea605f2cea759902df4653a02dfaffe0cb7727"
  ],
  "2018A": [
    "https://www.aapt.org/physicsteam/2019/upload/Fma-2018-A.pdf",
    190632,
    "933b3229241839726f79525d4f37d5964ddead1734b878252645ce864dcbb808"
  ],
  "2018B": [
    "https://www.aapt.org/physicsteam/2019/upload/Fma-2018-B.pdf",
    170628,
    "392f854090a513404b38c7592d93ad7d36665217b6f755bfb2b751c957b0e580"
  ],
  "2019A": [
    "https://www.aapt.org/physicsteam/upload/2019_Fma_A.pdf",
    187288,
    "7d8ced296e35a9882bc8761247efdc7ea8b335f2c61b379db0e95c87d5cee60b"
  ],
  "2019B": [
    "https://www.aapt.org/physicsteam/upload/2019_Fma_B.pdf",
    191344,
    "2d13ef513df6d31a3776b710273dc6f81d35355c81d422e9079572f7aedd859a"
  ],
  "2020A": [
    "https://www.aapt.org/physicsteam/upload/2020_Fma_A_v2.pdf",
    195675,
    "45369c4a721e75b3a76e8d6237d1906c743d28ef270b207242963edacb7438c6"
  ],
  "2020B": [
    "https://www.aapt.org/physicsteam/upload/2020_Fma_B.pdf",
    191932,
    "1f8a5f37e72fb42d58af078492820e2748ad21cdd68025a7f9c3267dead589c9"
  ],
  "2021": [
    "https://www.aapt.org/physicsteam/upload/F-ma-2021.pdf",
    293106,
    "066bb58b2b32314ed196459cafac3994648a2cf3eccd4ad986b33310ce6f6162"
  ],
  "2022A": [
    "https://www.aapt.org/physicsteam/upload/2022_Fma_Exam_A-2.pdf",
    207335,
    "1da9dc454485d71068d2aea105efe56de8935861176b31b364a819e0b2b97685"
  ],
  "2022B": [
    "https://www.aapt.org/physicsteam/upload/2022_Fma_Exam_B.pdf",
    213813,
    "e5629999dcd15b4118cd7aad68402a03641e82beb2b94f52a9ec8ea4efc561b4"
  ],
  "2023": [
    "https://www.aapt.org/physicsteam/upload/2023_F-ma_Exam.pdf",
    312064,
    "aab7e2c3c60710aa6e6e9aa88623920402f1b072f76c792aee3a4d3e650867a1"
  ],
  "2024": [
    "https://www.aapt.org/physicsteam/upload/2024_F-ma_Exam.pdf",
    564542,
    "81819eb4235db2c0374c527753dc733a4c8b0b81b38526924ecf02bc096edc35"
  ],
  "2025": [
    "https://www.aapt.org/physicsteam/upload/2025_FMA-exam.pdf",
    490735,
    "2d979b4735b845e3bc387f1e365238ed8525393f17fe3841f1f9a5c976379693"
  ],
  "2026": [
    "https://www.aapt.org/physicsteam/upload/2026_FMA_exam.pdf",
    477013,
    "e688f8db17f043bb76481c0f21db1a399e564c177db22b0b87fcca7e07162fff"
  ]
}));
const app = 'https://suriyavel-jpeg.github.io';
const headers = {
  'Access-Control-Allow-Origin': app,
  'Vary': 'Origin',
  'Cache-Control':'private, no-store',
  'X-Content-Type-Options':'nosniff',
  'X-Robots-Tag':'noindex, nofollow'
};
const issue = reason => new Response('Paper unavailable. '+reason,{status:502,headers});
const fail = status=>new Response('Paper unavailable.',{status, headers});
export default {
  async fetch(request) {
    const url=new URL(request.url);
    if (url.pathname==='/') return Response.redirect(app+'/fnet/#practice',302);
    if (request.method!=='GET') return fail(405);
    if(request.headers.get('Origin')!==app) return fail(403);
    const match=/^\/exam\/(\d{4}[AB]?)$/.exec(url.pathname);
    const entry=match && papers.get(match[1]);
    if(!entry || url.search) return fail(404);
    const [source,size,hash]=entry;
    // Only retrieve a requested public AAPT practice paper. Never store a copy here.
    try {
      const resp=await fetch(source,{redirect:'manual',headers:{'Accept':'application/pdf'}});
      if(resp.status!==200)return issue('source-'+resp.status);
      if(Number(resp.headers.get('Content-Length'))>size)return issue('size');
      const bytes=await resp.arrayBuffer();
      if(bytes.byteLength!==size)return issue('length-'+bytes.byteLength);
      const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
      if(Array.from(digest,n=>n.toString(16).padStart(2,'0')).join('')!==hash)return issue('version');
      return new Response(bytes,{headers:{...headers,'Content-Type':'application/pdf'}});
    } catch(e) { console.warn('Paper request failed',e.message);return issue('fetch'); }
  }
};
