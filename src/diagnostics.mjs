// Prefer the provider's structured error over the CLI's unrelated startup warnings.
export function classify(text='',terminal='',timedOut=false){
 const clean=text.replaceAll('\\n',' ').replaceAll('\\','')
 const stage=clean.match(/"moderation_stage"\s*:\s*"(input|output)"/)?.[1]
 const category=clean.match(/"categories"\s*:\s*\[\s*"([\w/-]+)"/)?.[1]
 if(/moderation_blocked|content_policy_violation/.test(clean)){
  const where=({output:'生成结果',input:'输入图片或提示词'})[stage]||'本次编辑'
  return {code:'moderation_blocked',stage,category,message:where+'未通过图像服务审核'+(category==='sexual'?'（服务标记为性相关内容）':'')+'。'}
 }
 if(timedOut)return {code:'timeout',message:'生图等待超时，未收到图片。'}
 if(/usage_limit_reached|insufficient_quota|rate_limit_exceeded|HTTP 429/i.test(clean)||/rate limit|usage limit|额度不足/i.test(terminal)){
  // Only the reset time is taken from the service text, never the message itself.
  const until=(terminal+' '+clean).match(/try again at ([A-Za-z0-9 ,:]{1,40})(?=[."]|\s*$)/i)?.[1].trim()
  return /\d{1,2}:\d{2}/.test(until)?{code:'limit',until,message:'生图额度已用完，'+until+' 后可重试。'}:{code:'limit',message:'生图额度不足或请求受限，请稍后重试。'}
 }
 if(/invalid_api_key|unauthorized|HTTP 401|authentication failed|not logged in/i.test(clean))return {code:'login',message:'请先在终端运行 codex login 登录。'}
 if(/ECONNREFUSED|ECONNRESET|ETIMEDOUT|stream disconnected|connection refused|failed to connect|network is unreachable/i.test(terminal))return {code:'network',message:'网络连接失败，未收到图片。'}
 if(/safety (system|polic)|moderation|policy violation|内容审核|安全系统|安全策略/i.test(terminal))return {code:'safety',message:'图像服务提示安全限制，未返回图片。'}
 return {code:'no_image',message:'未收到图片，服务未提供可确认的原因。'}
}
