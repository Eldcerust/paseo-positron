#import <UIKit/UIKit.h>
void copy_link(const char *url) {
    UIPasteboard.generalPasteboard.string = [NSString stringWithUTF8String:url];
}

@interface PaseoLinkSheet : UIViewController
@property(nonatomic,copy) NSString *link;
@end

@implementation PaseoLinkSheet
- (void)viewDidLoad {
    [super viewDidLoad];
    self.view.backgroundColor = UIColor.systemBackgroundColor;
    UILabel *title = [UILabel new];
    title.text = self.link;
    title.font = [UIFont preferredFontForTextStyle:UIFontTextStyleHeadline];
    title.lineBreakMode = NSLineBreakByTruncatingTail;
    title.adjustsFontForContentSizeCategory = YES;
    UIStackView *stack = [[UIStackView alloc] initWithArrangedSubviews:@[title]];
    stack.axis = UILayoutConstraintAxisVertical;
    stack.translatesAutoresizingMaskIntoConstraints = NO;
    [stack setCustomSpacing:14 afterView:title];
    [self.view addSubview:stack];
    for (int i=0;i<2;i++) {
        UIButtonConfiguration *config = UIButtonConfiguration.plainButtonConfiguration;
        config.title = i ? @"Copy link" : @"Open in default browser";
        config.image = [UIImage systemImageNamed:i ? @"doc.on.doc" : @"arrow.up.right.square"];
        config.imagePadding = 12;
        config.baseForegroundColor = UIColor.labelColor;
        config.contentInsets = NSDirectionalEdgeInsetsMake(8,0,8,0);
        UIButton *button = [UIButton buttonWithConfiguration:config primaryAction:nil];
        button.contentHorizontalAlignment = UIControlContentHorizontalAlignmentLeading;
        [button addTarget:self action:i ? @selector(copyURL) : @selector(openURL) forControlEvents:UIControlEventTouchUpInside];
        [stack addArrangedSubview:button];
        [button.heightAnchor constraintGreaterThanOrEqualToConstant:48].active = YES;
    }
    [NSLayoutConstraint activateConstraints:@[
      [stack.topAnchor constraintEqualToAnchor:self.view.topAnchor constant:30],
      [stack.leadingAnchor constraintEqualToAnchor:self.view.safeAreaLayoutGuide.leadingAnchor constant:16],
      [stack.trailingAnchor constraintEqualToAnchor:self.view.safeAreaLayoutGuide.trailingAnchor constant:-16]
    ]];
}
- (void)copyURL {
    UIPasteboard.generalPasteboard.string = self.link;
    [self dismissViewControllerAnimated:YES completion:nil];
}
- (void)openURL {
    NSURL *url = [NSURL URLWithString:self.link];
    [self dismissViewControllerAnimated:YES completion:^{
        if (url) [UIApplication.sharedApplication openURL:url options:@{} completionHandler:nil];
    }];
}
@end

void show_link(const char *url) {
    UIWindow *window = nil;
    for (UIScene *scene in UIApplication.sharedApplication.connectedScenes) {
        if (scene.activationState == UISceneActivationStateForegroundActive &&
            [scene isKindOfClass:UIWindowScene.class]) {
            window = ((UIWindowScene *)scene).keyWindow;
            if (window) break;
        }
    }
    UIViewController *vc = window.rootViewController;
    while (vc.presentedViewController) vc = vc.presentedViewController;
    if (!vc || [vc isKindOfClass:PaseoLinkSheet.class]) return;
    PaseoLinkSheet *sheet = [PaseoLinkSheet new];
    sheet.link = [NSString stringWithUTF8String:url];
    sheet.modalPresentationStyle = UIModalPresentationPageSheet;
    sheet.sheetPresentationController.prefersGrabberVisible = YES;
    sheet.sheetPresentationController.detents = @[
      [UISheetPresentationControllerDetent customDetentWithIdentifier:@"actions" resolver:^CGFloat(id<UISheetPresentationControllerDetentResolutionContext> ctx) {
          return MIN(ctx.maximumDetentValue, 160 + [UIFont preferredFontForTextStyle:UIFontTextStyleHeadline].lineHeight);
      }]
    ];
    [vc presentViewController:sheet animated:YES completion:nil];
}
