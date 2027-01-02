import json
import struct
import os
import subprocess,plistlib,zipfile,stat,hashlib
from pathlib import Path
# Both iOS linkers produce a thin arm64 Mach-O. Flaremend needs this
# LC_RPATH to resolve dylibs added to Frameworks during re-signing.
def require_frameworks_rpath(binary):
    magic, cpu, _, _, count, _, _, _ = struct.unpack_from("<8I", binary)
    if (magic, cpu) != (0xfeedfacf, 0x0100000c):
        raise ValueError("Expected an arm64 Mach-O executable")
    offset = 32
    for _ in range(count):
        command, size = struct.unpack_from("<II", binary, offset)
        if command == 0x8000001c:  # LC_RPATH
            start, = struct.unpack_from("<I", binary, offset + 8)
            path = binary[offset + start:offset + size].split(b"\0", 1)[0]
            if path == b"@executable_path/Frameworks":
                return
        offset += size
    raise ValueError("Missing LC_RPATH @executable_path/Frameworks")

app=Path('Payload/PaseoPositron.app')
exe=app/'PaseoPositron'
require_frameworks_rpath(exe.read_bytes())
assert exe.stat().st_size>9_000_000
info=dict(CFBundleIdentifier='sh.paseo.rust',CFBundleName='Paseo Positron',CFBundleDisplayName='Paseo Positron',CFBundlePackageType='APPL',CFBundleExecutable=exe.name,CFBundleVersion='26',CFBundleShortVersionString=json.loads(Path('src-tauri/tauri.conf.json').read_text())['version'],CFBundleDevelopmentRegion='en',MinimumOSVersion='18.0',UIDeviceFamily=[1,2],CFBundleSupportedPlatforms=['iPhoneOS'],LSRequiresIPhoneOS=True,DTPlatformName='iphoneos',DTSDKName='iphoneos26.5',UILaunchScreen={},CFBundleIconFiles=['Icon60','Icon76','Icon83.5'],NSLocalNetworkUsageDescription='Connect to your Paseo daemon on the local network.',NSMicrophoneUsageDescription='Record voice commands in Paseo.',NSCameraUsageDescription='Scan a Paseo pairing code.',NSPhotoLibraryUsageDescription='Attach photos to messages.',NSAppTransportSecurity={'NSAllowsLocalNetworking':True},UISupportedInterfaceOrientations=['UIInterfaceOrientationPortrait','UIInterfaceOrientationLandscapeLeft','UIInterfaceOrientationLandscapeRight','UIInterfaceOrientationPortraitUpsideDown'])
if os.getenv('PASEO_IOS_SDK_VERSION'): info['DTSDKName']='iphoneos'+os.environ['PASEO_IOS_SDK_VERSION']
include_widget = os.getenv('PASEO_IOS_NO_WIDGET') != '1'
if include_widget:
 info['NSSupportsLiveActivities']=True
# Tao supplies the scene delegate dynamically. UIKit requires scene adoption
# at launch when the app is linked against the iOS 27 SDK.
info['UIApplicationSceneManifest'] = {
    'UIApplicationSupportsMultipleScenes': False,
    'UISceneConfigurations': {},
}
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
suffix = '' if include_widget else '-no-widget'
out=Path('paseo-rust-ios-'+info['CFBundleShortVersionString']+suffix+'.ipa')
with zipfile.ZipFile(out,'w',compression=zipfile.ZIP_DEFLATED) as z:
 for f in sorted(app.rglob('*')):
  if not include_widget and app/'PlugIns' in f.parents: continue
  if f.is_file(): z.write(f)
with zipfile.ZipFile(out) as z:
 assert z.testzip() is None and z.getinfo(str(exe)).external_attr>>16 & stat.S_IXUSR
 assert (str(ext/'PaseoRuns') in z.namelist()) == include_widget
 assert plistlib.loads(z.read(str(app/'Info.plist')))==info
print(out, out.stat().st_size,hashlib.sha256(out.read_bytes()).hexdigest())
