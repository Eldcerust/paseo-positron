use crate::desktop_log::record;
use gtk::prelude::*;
use std::{
    cell::{Cell, RefCell},
    rc::Rc,
    time::{Duration, Instant},
};
use webkit2gtk::{WebView, WebViewExt};

#[derive(Default)]
struct Recovery {
    delay: Duration,
    last_reload: Cell<Option<Instant>>,
    stalled: Cell<Option<Instant>>,
    prompt: RefCell<Option<gtk::MessageDialog>>,
}

impl Recovery {
    fn allow_reload(&self, now: Instant) -> bool {
        if self
            .last_reload
            .get()
            .is_some_and(|last| now.duration_since(last) < Duration::from_secs(60))
        {
            return false;
        }
        self.last_reload.set(Some(now));
        true
    }

    fn clear(&self) {
        self.stalled.set(None);
        let prompt = self.prompt.borrow_mut().take();
        if let Some(dialog) = prompt {
            dialog.close();
        }
    }

    fn schedule_prompt(self: &Rc<Self>, view: &WebView, start: Instant) {
        let weak = view.downgrade();
        let recovery = Rc::downgrade(self);
        glib::timeout_add_local_once(self.delay, move || {
            let (Some(view), Some(state)) = (weak.upgrade(), recovery.upgrade()) else {
                return;
            };
            // A recovery or a later stall invalidates this timer.
            if state.stalled.get() == Some(start)
                && !view.is_web_process_responsive()
                && state.prompt.borrow().is_none()
            {
                record(&format!(
                    "renderer stalled elapsed_ms={}",
                    start.elapsed().as_millis()
                ));
                state.ask(
                    &view,
                    "Paseo has stopped responding. Reloading may lose unsaved work.",
                );
            }
        });
    }

    fn ask(self: &Rc<Self>, view: &WebView, message: &str) {
        let parent = view
            .toplevel()
            .and_then(|w| w.downcast::<gtk::Window>().ok());
        let dialog = gtk::MessageDialog::new(
            parent.as_ref(),
            gtk::DialogFlags::DESTROY_WITH_PARENT,
            gtk::MessageType::Warning,
            gtk::ButtonsType::None,
            message,
        );
        dialog.add_button("Wait", gtk::ResponseType::Cancel);
        dialog.add_button("Reload", gtk::ResponseType::Accept);
        dialog.set_default_response(gtk::ResponseType::Cancel);
        let state = Rc::downgrade(self);
        let weak = view.downgrade();
        dialog.connect_response(move |dialog, response| {
            dialog.hide();
            let Some(state) = state.upgrade() else { return };
            if state.prompt.borrow_mut().take().is_none() {
                return;
            }
            if response == gtk::ResponseType::Accept {
                if let Some(view) = weak.upgrade() {
                    record("renderer manual_reload");
                    state.last_reload.set(Some(Instant::now()));
                    if state.stalled.take().is_some() && !view.is_web_process_responsive() {
                        // The termination callback must reload even during cooldown.
                        state.last_reload.set(None);
                        view.terminate_web_process();
                    } else {
                        view.reload();
                    }
                }
            } else {
                record("renderer reload_declined");
                // WebKit does not emit a new transition while the same hang continues.
                if let (Some(start), Some(view)) = (state.stalled.get(), weak.upgrade()) {
                    state.schedule_prompt(&view, start);
                }
            }
        });
        self.prompt.replace(Some(dialog.clone()));
        dialog.show_all();
    }
}

pub fn watch(view: WebView) {
    watch_with_delay(view, Duration::from_secs(30));
}

fn watch_with_delay(view: WebView, delay: Duration) {
    let state = Rc::new(Recovery {
        delay,
        ..Recovery::default()
    });
    let recovery = state.clone();
    view.connect_web_process_terminated(move |view, reason| {
        recovery.clear();
        let reload = recovery.allow_reload(Instant::now());
        record(&format!(
            "renderer terminated reason={reason:?} auto_reload={reload}"
        ));
        if reload {
            view.reload();
        } else {
            recovery.ask(
                view,
                "Paseo’s web process stopped again. Reload the window?",
            );
        }
    });
    view.connect_is_web_process_responsive_notify(move |view| {
        if view.is_web_process_responsive() {
            if let Some(start) = state.stalled.get() {
                record(&format!(
                    "renderer responsive elapsed_ms={}",
                    start.elapsed().as_millis()
                ));
                state.clear();
            }
        } else if state.stalled.get().is_none() {
            record("renderer unresponsive");
            let start = Instant::now();
            state.stalled.set(Some(start));
            state.schedule_prompt(view, start);
        }
    });
    view.connect_load_changed(|_, event| {
        if event == webkit2gtk::LoadEvent::Finished {
            record("renderer load_finished");
        }
    });
    record("renderer monitoring_started");
}

#[test]
fn limits_automatic_reloads() {
    let state = Recovery::default();
    let start = Instant::now();
    assert!(state.allow_reload(start));
    assert!(!state.allow_reload(start + Duration::from_secs(59)));
    assert!(state.allow_reload(start + Duration::from_secs(60)));
}

#[test]
#[ignore = "requires an isolated GTK display and HOME"]
fn reloads_after_termination() {
    gtk::init().unwrap();
    let window = gtk::Window::new(gtk::WindowType::Toplevel);
    let view = WebView::new();
    window.add(&view);
    window.show_all();
    watch(view.clone());
    let loads = Rc::new(Cell::new(0));
    let count = loads.clone();
    view.connect_load_changed(move |view, event| {
        if event != webkit2gtk::LoadEvent::Finished {
            return;
        }
        count.set(count.get() + 1);
        if count.get() == 1 {
            let view = view.clone();
            glib::idle_add_local_once(move || view.terminate_web_process());
        } else {
            gtk::main_quit();
        }
    });
    view.load_uri("data:text/html,renderer-test");
    glib::timeout_add_local_once(Duration::from_secs(15), gtk::main_quit);
    gtk::main();
    assert_eq!(loads.get(), 2);
}

#[test]
#[ignore = "requires isolated Xvfb, HOME and xdotool, run alone"]
fn wait_then_reload_during_continuous_stall() {
    exercise_stall(false);
}

#[test]
#[ignore = "requires isolated Xvfb, HOME and xdotool, run alone"]
fn recovery_while_waiting_cancels_prompt() {
    exercise_stall(true);
}

#[cfg(test)]
fn exercise_stall(recovers: bool) {
    gtk::init().unwrap();
    let window = gtk::Window::new(gtk::WindowType::Toplevel);
    window.set_title("Paseo stall test");
    window.set_default_size(400, 300);
    let view = WebView::new();
    window.add(&view);
    window.show_all();
    let delay = if recovers { 2000 } else { 300 };
    watch_with_delay(view.clone(), Duration::from_millis(delay));
    let recovered = Rc::new(Cell::new(false));
    if recovers {
        let flag = recovered.clone();
        view.connect_is_web_process_responsive_notify(move |view| {
            if view.is_web_process_responsive() {
                flag.set(true);
                glib::timeout_add_local_once(Duration::from_millis(delay + 300), gtk::main_quit);
            }
        });
    }
    let loads = Rc::new(Cell::new(0));
    let count = loads.clone();
    view.connect_load_changed(move |_, event| {
        if event == webkit2gtk::LoadEvent::Finished {
            count.set(count.get() + 1);
            if count.get() == 2 {
                gtk::main_quit();
            } else {
                glib::timeout_add_local_once(Duration::from_millis(400), || {
                    let _ = std::process::Command::new("xdotool")
                        .args([
                            "search",
                            "--name",
                            "^Paseo stall test$",
                            "mousemove",
                            "--window",
                            "%1",
                            "80",
                            "80",
                            "click",
                            "1",
                            "sleep",
                            "0.3",
                            "click",
                            "1",
                        ])
                        .status();
                });
            }
        }
    });
    let prompts = Rc::new(Cell::new(0));
    let seen = prompts.clone();
    glib::timeout_add_local(Duration::from_millis(50), move || {
        for window in gtk::Window::list_toplevels() {
            if let Ok(dialog) = window.downcast::<gtk::MessageDialog>() {
                if dialog.is_visible() {
                    seen.set(seen.get() + 1);
                    dialog.response(if seen.get() == 1 {
                        gtk::ResponseType::Cancel
                    } else {
                        gtk::ResponseType::Accept
                    });
                }
            }
        }
        glib::ControlFlow::Continue
    });
    let duration = if recovers { 6500 } else { 18000 };
    view.load_uri(&format!("data:text/html,<body style='height:100vh' onclick='let end=Date.now()+{duration};while(Date.now()<end){{}}'>Block renderer</body>"));
    glib::timeout_add_local_once(Duration::from_secs(13), gtk::main_quit);
    gtk::main();
    if recovers {
        assert!(recovered.get());
        assert_eq!(prompts.get(), 1);
        assert_eq!(loads.get(), 1);
    } else {
        assert_eq!(prompts.get(), 2);
        assert_eq!(loads.get(), 2);
    }
}
