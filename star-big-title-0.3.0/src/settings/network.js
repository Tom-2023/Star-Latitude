// Shared between onboarding and the searchable field guide. No settings run on page load.
export function networkHelp(z){
 const btn=(id,zh,en,kind='secondary')=>'<button type="button" class="'+kind+'" data-lan="'+id+'">'+z(zh,en)+'</button>'
 return '<details class="lan-help"><summary>'+z('扫码黑屏、连不上或下载失败？','Black screen, connection or download trouble?')+'</summary>'+
 '<p>'+z('先确认电脑和设备在同一个可信局域网、同一网段。电脑可插网线，手机允许相机、Wi-Fi 与本地网络。避开访客 Wi-Fi、客户端隔离和 VPN。多网卡请选连路由器的那张。','Use the same trusted LAN and subnet. Ethernet is fine. Allow Camera, Wi-Fi and Local Network on the device. Avoid guest networks, client isolation and VPNs. Select the adapter connected to the router.')+'</p>'+
 '<p>'+z('Win10 / 11　只在自家可信网络下，将网络类型设为「专用」。放行仅限本目录的 Star Latitude.exe、同网段、TCP 42880–42889。不会关闭防火墙。','Windows 10 / 11 · Use Private only on a trusted home network. The rule is limited to this Star Latitude.exe, local subnet and TCP 42880–42889. It never disables the firewall.')+'</p>'+
 '<div>'+btn('allow','一键放行星纬','Allow Star Latitude','hot')+btn('settings','打开防火墙设置 ↗','Open firewall ↗')+btn('network','查看网络类型 ↗','Network profile ↗')+btn('undo','撤销本次放行','Remove app rule','quiet')+'</div>'+
 '<output role="status" aria-live="polite"></output>'+
 '<p>'+z('手动操作　打开防火墙设置 → 允许应用或功能通过 → 更改设置 → 允许其他应用，选当前的 Star Latitude.exe，只勾「专用」。完成后刷新配对码。','Manual setup · Allow an app or feature → Change settings → Allow another app. Select the current Star Latitude.exe and check Private only. Refresh the pairing code.')+'</p>'+
 '<p>'+z('下载码只供安卓安装，10 分钟有效。打不开可直接用配对码走浏览器，或在电脑完整包内找到 APK，用 USB 传到手机。','The Android download QR expires after 10 minutes. Try web pairing instead, or copy the APK from the complete PC package by USB.')+'</p>'+
 '<div><button data-open="releases" class="secondary">GitHub ↗</button><button data-open="domestic" class="secondary">'+z('国内镜像','CNB mirror')+' ↗</button></div></details>'
}
export async function runNetwork(button,api,z){
 const host=button.closest('.lan-help'),out=host.querySelector('output'),action=button.dataset.lan
 if(host.getAttribute('aria-busy')==='true')return
 host.setAttribute('aria-busy','true')
 const tools=host.querySelectorAll('[data-lan]')
 for(const b of tools)b.disabled=true
 out.textContent=z('请查看系统提示…','Check for a Windows prompt…')
 const undo=action==='undo'
 const states={
  opened:['已请求打开系统设置。','Requested Windows settings.'],
  changed:undo?['本安装目录的星纬规则已撤销。','Removed the rule for this installation.']:['星纬规则已写入并回读，请刷新配对码重试。','Rule verified. Refresh your pairing code and try again.'],
  same:undo?['没有本程序添加的规则。','No matching rule.']:['已有此规则。请核对网卡、同网段与网络权限。','Rule already present. Check the adapter, subnet and permissions.'],
  off:['专用网络防火墙已关闭，未改动。请检查网络及第三方安全软件。','Private firewall off. No changes. Check network and security software.'],
  public:['未检测到专用网络，未放行。仅在可信网络上检查网络类型。','No active private network. Check your trusted network profile first.'],
  managed:['已有阻止规则或策略限制，未覆盖。请查看设置或联系管理员。','Existing block or policy. No override. Check settings or ask your administrator.'],
  conflict:['发现同名规则，未修改。请手动核对。','Conflicting rule left intact. Check manually.'],
  cancelled:['已取消，未改动。','Cancelled. Nothing changed.'],
  unverified:['无法确认规则状态，请打开防火墙设置核对。','Could not verify the rule. Check Windows Firewall.'],
  incomplete:['需要完整 Windows 安装目录。请用手动操作。','Requires the complete Windows package. Use manual setup.'],
  busy:['请先完成上一次操作。','Finish the previous request first.']
 }
 let state
 try{state=await api.lan?.(action)}catch{}finally{host.removeAttribute('aria-busy');for(const b of tools)b.disabled=false}
 out.textContent=z(...(states[state]||['无法执行，请从控制面板打开 Windows Defender 防火墙。','Use Windows Defender Firewall in Control Panel.']))
}
