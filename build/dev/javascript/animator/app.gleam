//// Animator -- an application for program-generated drawings.

import builtins
import data.{Library}
import drawing
import editor
import errors
import examples
import gleam/float
import gleam/int
import gleam/list
import gleam/option.{type Option, None, Some}
import gleam/result
import gleam/string
import lustre
import lustre/attribute as attr
import lustre/effect.{type Effect}
import lustre/element.{type Element}
import lustre/element/html
import lustre/event
import parser
import render.{type RenderPath}
import shape.{type Path}

/// Your app's public address, once you've deployed it in Problem 13, such as
/// "https://your-username.github.io/animator/".
pub const public_url = "https://alymoali.github.io/animator/"

/// Set to True if you would like your app's URL included in the course gallery.
pub const include_app_in_gallery = False

/// A link to your video from Problem 14, which anyone with the link can watch.
pub const video_url = ""

/// Set to True if you would like your video included in the course gallery.
pub const include_video_in_gallery = False

const default_code = "fn draw(shape_slider: Int) -> List(Path) {\n  [Path(Line(Point(0, 0), Point(100, 100)), 0, 10, 2)]\n}\n"

const stroke_color = "#89ddff"

const initial_shape_slider = 50

// ── Model ──────────────────────────────────────────────────────────────────────

pub type Model {
  Model(
    current_name: String,
    drawings: List(#(String, String)),
    source: String,
    code_open: Bool,
    error: Option(String),
    shape_slider: Int,
    speed: Float,
    paused: Bool,
    game_mode: Bool,
  )
}

pub type Msg {
  SetCode(String)
  SetShapeSlider(String)
  SetSpeed(String)
  TogglePause
  ResetClock
  ToggleGameMode
  RestartGame
  SelectDrawing(String)
  ToggleCode
}

// ── Init ───────────────────────────────────────────────────────────────────────

pub fn init(_flags: Nil) -> #(Model, Effect(Msg)) {
  let Library(current: current_name, drawings: drawings) =
    data.load_library(examples.all)
  let initial_source = lookup_source(drawings, current_name)
  let #(err, draw_fx) =
    evaluate_and_render(initial_shape_slider, initial_source)

  let model =
    Model(
      current_name: current_name,
      drawings: drawings,
      source: initial_source,
      code_open: True,
      error: err,
      shape_slider: initial_shape_slider,
      speed: 1.0,
      paused: False,
      game_mode: False,
    )

  #(
    model,
    effect.batch([
      editor.mount(initial_source, SetCode),
      draw_fx,
    ]),
  )
}

// ── Evaluation & Render Helpers ────────────────────────────────────────────────

fn run_source(shape_slider: Int, source: String) -> Result(List(Path), String) {
  case parser.parse_program(source, builtins.global_frame()) {
    Error(msg) -> Error(msg)
    Ok(program) ->
      drawing.try_draw(shape_slider, program)
      |> result.map_error(errors.error_message)
  }
}

fn to_render_paths(paths: List(Path)) -> List(RenderPath) {
  list.map(paths, fn(path) { render.render_path(path, stroke_color) })
}

fn evaluate_and_render(
  shape_slider: Int,
  source: String,
) -> #(Option(String), Effect(Msg)) {
  case run_source(shape_slider, source) {
    Ok(paths) -> #(None, set_drawing_effect(to_render_paths(paths)))
    Error(msg) -> #(Some(msg), set_drawing_effect([]))
  }
}

fn set_drawing_effect(paths: List(RenderPath)) -> Effect(Msg) {
  effect.from(fn(_) { render.set_drawing(paths) })
}

fn set_speed_effect(rate: Float) -> Effect(Msg) {
  effect.from(fn(_) { render.set_speed(rate) })
}

fn reset_clock_effect() -> Effect(Msg) {
  effect.from(fn(_) { render.reset_clock() })
}

fn set_game_mode_effect(enabled: Bool) -> Effect(Msg) {
  effect.from(fn(_) { render.set_game_mode(enabled) })
}

fn restart_game_effect() -> Effect(Msg) {
  effect.from(fn(_) { render.restart_game() })
}

fn parse_float(s: String) -> Result(Float, Nil) {
  case float.parse(s) {
    Ok(f) -> Ok(f)
    Error(_) -> int.parse(s) |> result.map(int.to_float)
  }
}

fn lookup_source(drawings: List(#(String, String)), target: String) -> String {
  case list.find(drawings, fn(entry) { entry.0 == target }) {
    Ok(#(_, src)) -> src
    Error(_) -> default_code
  }
}

fn update_drawing(
  drawings: List(#(String, String)),
  target: String,
  new_source: String,
) -> List(#(String, String)) {
  list.map(drawings, fn(entry) {
    let #(name, _) = entry
    case name == target {
      True -> #(name, new_source)
      False -> entry
    }
  })
}

fn persist(current_name: String, drawings: List(#(String, String))) -> Nil {
  data.save_library(Library(current: current_name, drawings: drawings))
}

// ── Update ─────────────────────────────────────────────────────────────────────

pub fn update(model: Model, msg: Msg) -> #(Model, Effect(Msg)) {
  case msg {
    ToggleCode -> #(Model(..model, code_open: !model.code_open), effect.none())

    SetCode(text) -> {
      let updated_drawings =
        update_drawing(model.drawings, model.current_name, text)
      persist(model.current_name, updated_drawings)
      let #(err, draw_fx) = evaluate_and_render(model.shape_slider, text)
      #(
        Model(
          ..model,
          drawings: updated_drawings,
          source: text,
          error: err,
        ),
        draw_fx,
      )
    }

    SetShapeSlider(raw) ->
      case int.parse(raw) {
        Error(_) -> #(model, effect.none())
        Ok(val) -> {
          let #(err, draw_fx) = evaluate_and_render(val, model.source)
          #(Model(..model, shape_slider: val, error: err), draw_fx)
        }
      }

    SetSpeed(raw) ->
      case parse_float(raw) {
        Error(_) -> #(model, effect.none())
        Ok(rate) -> #(
          Model(..model, speed: rate, paused: False),
          set_speed_effect(rate),
        )
      }

    TogglePause -> {
      let next_paused = !model.paused
      let applied_speed = case next_paused {
        True -> 0.0
        False -> model.speed
      }
      #(Model(..model, paused: next_paused), set_speed_effect(applied_speed))
    }

    ResetClock -> #(model, reset_clock_effect())

    ToggleGameMode -> {
      let next_mode = !model.game_mode
      case next_mode, model.paused {
        True, True -> #(
          Model(..model, game_mode: True, paused: False),
          effect.batch([
            set_speed_effect(model.speed),
            set_game_mode_effect(True),
          ]),
        )
        _, _ -> #(
          Model(..model, game_mode: next_mode),
          set_game_mode_effect(next_mode),
        )
      }
    }

    RestartGame -> #(model, restart_game_effect())

    SelectDrawing("") -> {
      let name = string.trim(data.prompt_drawing_name())
      case name {
        "" -> #(model, effect.none())
        new_name -> {
          let exists =
            list.any(model.drawings, fn(entry) { entry.0 == new_name })
          let #(next_drawings, next_source) = case exists {
            True -> #(model.drawings, lookup_source(model.drawings, new_name))
            False -> #(
              list.append(model.drawings, [#(new_name, default_code)]),
              default_code,
            )
          }
          persist(new_name, next_drawings)
          let #(err, draw_fx) =
            evaluate_and_render(model.shape_slider, next_source)
          let extra_fx = case model.game_mode {
            True -> restart_game_effect()
            False -> reset_clock_effect()
          }
          #(
            Model(
              ..model,
              current_name: new_name,
              drawings: next_drawings,
              source: next_source,
              error: err,
            ),
            effect.batch([
              editor.mount(next_source, SetCode),
              draw_fx,
              extra_fx,
            ]),
          )
        }
      }
    }

    SelectDrawing(name) -> {
      let next_source = lookup_source(model.drawings, name)
      persist(name, model.drawings)
      let #(err, draw_fx) = evaluate_and_render(model.shape_slider, next_source)
      let extra_fx = case model.game_mode {
        True -> restart_game_effect()
        False -> reset_clock_effect()
      }
      #(
        Model(
          ..model,
          current_name: name,
          source: next_source,
          error: err,
        ),
        effect.batch([
          editor.mount(next_source, SetCode),
          draw_fx,
          extra_fx,
        ]),
      )
    }
  }
}

// ── View ───────────────────────────────────────────────────────────────────────

pub fn view(model: Model) -> Element(Msg) {
  let app_class = case model.code_open {
    True -> "app"
    False -> "app code-hidden"
  }
  html.div([attr.class(app_class)], [
    html.div([attr.class("code-col")], [
      editor.view_panel(ToggleCode),
    ]),
    view_anim(model),
  ])
}

fn view_anim(model: Model) -> Element(Msg) {
  html.div([attr.class("anim-col")], [
    view_controls(model),
    html.div([attr.class("canvas-area")], [
      html.canvas([attr.id("animation-canvas"), attr.class("canvas")]),
      view_error(model.error),
    ]),
  ])
}

fn view_controls(model: Model) -> Element(Msg) {
  let pause_label = case model.paused {
    True -> "▶"
    False -> "⏸"
  }
  let game_btn_class = case model.game_mode {
    True -> "game-btn active"
    False -> "game-btn"
  }
  let game_btn_label = case model.game_mode {
    True -> "Exit Phase Dash"
    False -> "Play Phase Dash"
  }
  html.div([attr.class("control-bar")], [
    view_reveal_code(model),
    html.select(
      [
        attr.class("drawing-select"),
        attr.attribute("data-test-id", "drawing-select"),
        attr.value(model.current_name),
        event.on_change(SelectDrawing),
      ],
      list.append(
        list.map(model.drawings, fn(entry) {
          let #(name, _) = entry
          html.option(
            [attr.value(name), attr.selected(name == model.current_name)],
            name,
          )
        }),
        [html.option([attr.value("")], "+ New drawing...")],
      ),
    ),
    html.label([attr.class("slider-control")], [
      html.span([], [html.text("Shape: " <> int.to_string(model.shape_slider))]),
      html.input([
        attr.type_("range"),
        attr.attribute("data-test-id", "shape-slider"),
        attr.attribute("min", "0"),
        attr.attribute("max", "100"),
        attr.value(int.to_string(model.shape_slider)),
        event.on_input(SetShapeSlider),
        event.on_change(SetShapeSlider),
      ]),
    ]),
    html.label([attr.class("slider-control")], [
      html.span([], [
        html.text("Speed: " <> float.to_string(model.speed) <> "x"),
      ]),
      html.input([
        attr.type_("range"),
        attr.attribute("data-test-id", "speed-slider"),
        attr.attribute("min", "-3"),
        attr.attribute("max", "3"),
        attr.attribute("step", "0.1"),
        attr.value(float.to_string(model.speed)),
        event.on_input(SetSpeed),
        event.on_change(SetSpeed),
      ]),
    ]),
    html.button(
      [
        attr.class("icon-btn"),
        attr.attribute("title", "Play / Pause"),
        event.on_click(TogglePause),
      ],
      [html.text(pause_label)],
    ),
    html.button(
      [
        attr.class("icon-btn"),
        attr.attribute("title", "Reset animation"),
        event.on_click(ResetClock),
      ],
      [html.text("↺")],
    ),
    html.button(
      [
        attr.class(game_btn_class),
        attr.attribute("title", "Toggle Phase Dash game mode"),
        event.on_click(ToggleGameMode),
      ],
      [html.text(game_btn_label)],
    ),
    case model.game_mode {
      True ->
        html.button(
          [
            attr.class("icon-btn"),
            attr.attribute("title", "Restart Phase Dash"),
            event.on_click(RestartGame),
          ],
          [html.text("Restart")],
        )
      False -> element.none()
    },
  ])
}

fn view_error(error: Option(String)) -> Element(Msg) {
  case error {
    None -> element.none()
    Some(msg) -> html.pre([attr.class("error-banner")], [html.text(msg)])
  }
}

fn view_reveal_code(model: Model) -> Element(Msg) {
  case model.code_open {
    True -> element.none()
    False ->
      html.button(
        [
          attr.class("icon-btn"),
          attr.attribute("title", "Show code"),
          event.on_click(ToggleCode),
        ],
        [html.text("⟩")],
      )
  }
}

// ── Main ───────────────────────────────────────────────────────────────────────

pub fn main() -> Nil {
  let app = lustre.application(init, update, view)
  let assert Ok(_) = lustre.start(app, "#app", Nil)
  Nil
}