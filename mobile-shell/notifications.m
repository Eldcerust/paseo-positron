#import <UIKit/UIKit.h>
#import <UserNotifications/UserNotifications.h>

extern void paseo_tapped(const char *json);
extern void paseo_active(bool active);
extern void paseo_result(void *context, bool success);

@interface PaseoNotifications : NSObject<UNUserNotificationCenterDelegate>
@end
@implementation PaseoNotifications
- (void)background:(NSNotification *)note { paseo_active(false); }
- (void)foreground:(NSNotification *)note { paseo_active(true); }
- (void)userNotificationCenter:(UNUserNotificationCenter *)center
       willPresentNotification:(UNNotification *)note
         withCompletionHandler:(void (^)(UNNotificationPresentationOptions))finish {
    finish(UNNotificationPresentationOptionBanner | UNNotificationPresentationOptionList | UNNotificationPresentationOptionSound);
}
- (void)userNotificationCenter:(UNUserNotificationCenter *)center
 didReceiveNotificationResponse:(UNNotificationResponse *)response
          withCompletionHandler:(void (^)(void))finish {
    if ([response.actionIdentifier isEqualToString:UNNotificationDefaultActionIdentifier]) {
        NSString *data=response.notification.request.content.userInfo[@"paseo"];
        if ([data isKindOfClass:NSString.class]) paseo_tapped(data.UTF8String);
    }
    finish();
}
@end
static PaseoNotifications *delegate;
void paseo_install(void) {
    delegate=[PaseoNotifications new];
    UNUserNotificationCenter.currentNotificationCenter.delegate=delegate;
    NSNotificationCenter *center=NSNotificationCenter.defaultCenter;
    [center addObserver:delegate selector:@selector(background:) name:UIApplicationDidEnterBackgroundNotification object:nil];
    [center addObserver:delegate selector:@selector(foreground:) name:UIApplicationDidBecomeActiveNotification object:nil];
}
void paseo_notify(const char *json,void *context) {
    UNUserNotificationCenter *center=UNUserNotificationCenter.currentNotificationCenter;
    if (!json) {
        [center requestAuthorizationWithOptions:UNAuthorizationOptionAlert|UNAuthorizationOptionSound completionHandler:^(BOOL granted,NSError *error){
            paseo_result(context,granted && !error);
        }];
        return;
    }
    NSDictionary *input=[NSJSONSerialization JSONObjectWithData:[[NSString stringWithUTF8String:json] dataUsingEncoding:NSUTF8StringEncoding] options:0 error:nil];
    UNMutableNotificationContent *content=[UNMutableNotificationContent new];
    content.title=input[@"title"];
    if ([input[@"body"] isKindOfClass:NSString.class]) content.body=input[@"body"];
    content.sound=UNNotificationSound.defaultSound;
    if ([input[@"data"] isKindOfClass:NSDictionary.class]) {
        NSData *data=[NSJSONSerialization dataWithJSONObject:input[@"data"] options:0 error:nil];
        content.userInfo=@{@"paseo":[[NSString alloc] initWithData:data encoding:NSUTF8StringEncoding]};
    }
    UNNotificationRequest *request=[UNNotificationRequest requestWithIdentifier:NSUUID.UUID.UUIDString content:content trigger:nil];
    [center addNotificationRequest:request withCompletionHandler:^(NSError *error){paseo_result(context,error==nil);}];
}
