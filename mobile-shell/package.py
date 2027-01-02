import json
import os
import subprocess,plistlib,zipfile,stat,hashlib
from pathlib import Path
app=Path('Payload/PaseoPositron.app')
exe=app/'PaseoPositron'
assert exe.stat().st_size>9_000_000
info=dict(CFBundleIdentifier='sh.paseo.rust',CFBundleName='Paseo Positron',CFBundleDisplayName='Paseo Positron',CFBundlePackageType='APPL',CFBundleExecutable=exe.name,CFBundleVersion='16',CFBundleShortVersionString=json.loads(Path('src-tauri/tauri.conf.json').read_text())['version'],CFBundleDevelopmentRegion='en',MinimumOSVersion='18.0',UIDeviceFamily=[1,2],CFBundleSupportedPlatforms=['iPhoneOS'],LSRequiresIPhoneOS=True,DTPlatformName='iphoneos',DTSDKName='iphoneos26.5',UILaunchScreen={},CFBundleIconFiles=['Icon60','Icon76','Icon83.5'],NSLocalNetworkUsageDescription='Connect to your Paseo daemon on the local network.',NSMicrophoneUsageDescription='Record voice commands in Paseo.',NSCameraUsageDescription='Scan a Paseo pairing code.',NSPhotoLibraryUsageDescription='Attach photos to messages.',NSAppTransportSecurity={'NSAllowsLocalNetworking':True},UISupportedInterfaceOrientations=['UIInterfaceOrientationPortrait','UIInterfaceOrientationLandscapeLeft','UIInterfaceOrientationLandscapeRight','UIInterfaceOrientationPortraitUpsideDown'])
if os.getenv('PASEO_IOS_SDK_VERSION'): info['DTSDKName']='iphoneos'+os.environ['PASEO_IOS_SDK_VERSION']
info['NSSupportsLiveActivities']=True
ext=app/'PlugIns/PaseoRuns.appex'
widget={key:info[key] for key in ('CFBundleVersion','CFBundleShortVersionString','MinimumOSVersion','UIDeviceFamily','CFBundleSupportedPlatforms','CFBundleDevelopmentRegion','DTPlatformName','DTSDKName')}
widget.update(CFBundleName='PaseoRuns',CFBundleDisplayName='Paseo Positron Runs',CFBundleExecutable='PaseoRuns',
              CFBundlePackageType='XPC!',CFBundleIdentifier=info['CFBundleIdentifier']+'.runs',
              NSExtension={'NSExtensionPointIdentifier':'com.apple.widgetkit-extension'})
(ext/'Info.plist').write_bytes(plistlib.dumps(widget,fmt=plistlib.FMT_BINARY))
subprocess.run(['ldid','-S',str(ext/'PaseoRuns')],check=True)
for name,size in [('60@2x',120),('60@3x',180),('76@2x',152),('83.5@2x',167)]:
 subprocess.run(['magick','../packages/app/assets/images/icon.png','-resize',str(size)+'x'+str(size),str(app/('Icon'+name+'.png'))],check=True)
(app/'Info.plist').write_bytes(plistlib.dumps(info,fmt=plistlib.FMT_BINARY))
subprocess.run(['ldid','-S',str(exe)],check=True)
out=Path('paseo-rust-ios-'+info['CFBundleShortVersionString']+'.ipa')
with zipfile.ZipFile(out,'w',compression=zipfile.ZIP_DEFLATED) as z:
 for f in sorted(app.rglob('*')):
  if f.is_file(): z.write(f)
with zipfile.ZipFile(out) as z:
 assert z.testzip() is None and z.getinfo(str(exe)).external_attr>>16 & stat.S_IXUSR
 assert plistlib.loads(z.read(str(app/'Info.plist')))==info
print(out, out.stat().st_size,hashlib.sha256(out.read_bytes()).hexdigest())
