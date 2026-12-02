//# sourceMappingURL=app.mjs.map
import * as $float from "../gleam_stdlib/gleam/float.mjs";
import * as $int from "../gleam_stdlib/gleam/int.mjs";
import * as $list from "../gleam_stdlib/gleam/list.mjs";
import * as $option from "../gleam_stdlib/gleam/option.mjs";
import { Some, Option$None$const } from "../gleam_stdlib/gleam/option.mjs";
import * as $result from "../gleam_stdlib/gleam/result.mjs";
import * as $string from "../gleam_stdlib/gleam/string.mjs";
import * as $lustre from "../lustre/lustre.mjs";
import * as $attr from "../lustre/lustre/attribute.mjs";
import * as $effect from "../lustre/lustre/effect.mjs";
import * as $element from "../lustre/lustre/element.mjs";
import * as $html from "../lustre/lustre/element/html.mjs";
import * as $event from "../lustre/lustre/event.mjs";
import * as $builtins from "./builtins.mjs";
import * as $data from "./data.mjs";
import { Library } from "./data.mjs";
import * as $drawing from "./drawing.mjs";
import * as $editor from "./editor.mjs";
import * as $errors from "./errors.mjs";
import * as $examples from "./examples.mjs";
import {
  Ok,
  List$Empty$const as $List$Empty$const,
  prepend as listPrepend,
  CustomType as $CustomType,
  makeError,
} from "./gleam.mjs";
import * as $parser from "./parser.mjs";
import * as $render from "./render.mjs";
import * as $shape from "./shape.mjs";

const FILEPATH = "src/app.gleam";

export class Model extends $CustomType {
  constructor(current_name, drawings, source, code_open, error, shape_slider, speed, paused, game_mode) {
    super();
    this.current_name = current_name;
    this.drawings = drawings;
    this.source = source;
    this.code_open = code_open;
    this.error = error;
    this.shape_slider = shape_slider;
    this.speed = speed;
    this.paused = paused;
    this.game_mode = game_mode;
  }
}
export const Model$Model = (current_name, drawings, source, code_open, error, shape_slider, speed, paused, game_mode) =>
  new Model(current_name,
  drawings,
  source,
  code_open,
  error,
  shape_slider,
  speed,
  paused,
  game_mode);
export const Model$isModel = (value) => value instanceof Model;
export const Model$Model$current_name = (value) => value.current_name;
export const Model$Model$0 = (value) => value.current_name;
export const Model$Model$drawings = (value) => value.drawings;
export const Model$Model$1 = (value) => value.drawings;
export const Model$Model$source = (value) => value.source;
export const Model$Model$2 = (value) => value.source;
export const Model$Model$code_open = (value) => value.code_open;
export const Model$Model$3 = (value) => value.code_open;
export const Model$Model$error = (value) => value.error;
export const Model$Model$4 = (value) => value.error;
export const Model$Model$shape_slider = (value) => value.shape_slider;
export const Model$Model$5 = (value) => value.shape_slider;
export const Model$Model$speed = (value) => value.speed;
export const Model$Model$6 = (value) => value.speed;
export const Model$Model$paused = (value) => value.paused;
export const Model$Model$7 = (value) => value.paused;
export const Model$Model$game_mode = (value) => value.game_mode;
export const Model$Model$8 = (value) => value.game_mode;

export class SetCode extends $CustomType {
  constructor($0) {
    super();
    this[0] = $0;
  }
}
export const Msg$SetCode = ($0) => new SetCode($0);
export const Msg$isSetCode = (value) => value instanceof SetCode;
export const Msg$SetCode$0 = (value) => value[0];

export class SetShapeSlider extends $CustomType {
  constructor($0) {
    super();
    this[0] = $0;
  }
}
export const Msg$SetShapeSlider = ($0) => new SetShapeSlider($0);
export const Msg$isSetShapeSlider = (value) => value instanceof SetShapeSlider;
export const Msg$SetShapeSlider$0 = (value) => value[0];

export class SetSpeed extends $CustomType {
  constructor($0) {
    super();
    this[0] = $0;
  }
}
export const Msg$SetSpeed = ($0) => new SetSpeed($0);
export const Msg$isSetSpeed = (value) => value instanceof SetSpeed;
export const Msg$SetSpeed$0 = (value) => value[0];

export class TogglePause extends $CustomType {}
export const Msg$TogglePause$const = new TogglePause();
export const Msg$TogglePause = () => Msg$TogglePause$const;
export const Msg$isTogglePause = (value) => value instanceof TogglePause;

export class ResetClock extends $CustomType {}
export const Msg$ResetClock$const = new ResetClock();
export const Msg$ResetClock = () => Msg$ResetClock$const;
export const Msg$isResetClock = (value) => value instanceof ResetClock;

export class ToggleGameMode extends $CustomType {}
export const Msg$ToggleGameMode$const = new ToggleGameMode();
export const Msg$ToggleGameMode = () => Msg$ToggleGameMode$const;
export const Msg$isToggleGameMode = (value) => value instanceof ToggleGameMode;

export class RestartGame extends $CustomType {}
export const Msg$RestartGame$const = new RestartGame();
export const Msg$RestartGame = () => Msg$RestartGame$const;
export const Msg$isRestartGame = (value) => value instanceof RestartGame;

export class SelectDrawing extends $CustomType {
  constructor($0) {
    super();
    this[0] = $0;
  }
}
export const Msg$SelectDrawing = ($0) => new SelectDrawing($0);
export const Msg$isSelectDrawing = (value) => value instanceof SelectDrawing;
export const Msg$SelectDrawing$0 = (value) => value[0];

export class ToggleCode extends $CustomType {}
export const Msg$ToggleCode$const = new ToggleCode();
export const Msg$ToggleCode = () => Msg$ToggleCode$const;
export const Msg$isToggleCode = (value) => value instanceof ToggleCode;

const initial_shape_slider = 50;

const stroke_color = "#89ddff";

const default_code = "fn draw(shape_slider: Int) -> List(Path) {\n  [Path(Line(Point(0, 0), Point(100, 100)), 0, 10, 2)]\n}\n";

/**
 * Your app's public address, once you've deployed it in Problem 13, such as
 * "https://your-username.github.io/animator/".
 */
export const public_url = "https://alymoali.github.io/animator/";

/**
 * Set to True if you would like your app's URL included in the course gallery.
 */
export const include_app_in_gallery = false;

/**
 * A link to your video from Problem 14, which anyone with the link can watch.
 */
export const video_url = "";

/**
 * Set to True if you would like your video included in the course gallery.
 */
export const include_video_in_gallery = false;

function set_drawing_effect(paths) {
  return $effect.from((_) => { return $render.set_drawing(paths); });
}

function to_render_paths(paths) {
  return $list.map(
    paths,
    (path) => { return $render.render_path(path, stroke_color); },
  );
}

function run_source(shape_slider, source) {
  let $ = $parser.parse_program(source, $builtins.global_frame());
  if ($ instanceof Ok) {
    let program = $[0];
    let _pipe = $drawing.try_draw(shape_slider, program);
    return $result.map_error(_pipe, $errors.error_message);
  } else {
    return $;
  }
}

function evaluate_and_render(shape_slider, source) {
  let $ = run_source(shape_slider, source);
  if ($ instanceof Ok) {
    let paths = $[0];
    return [Option$None$const, set_drawing_effect(to_render_paths(paths))];
  } else {
    let msg = $[0];
    return [new Some(msg), set_drawing_effect($List$Empty$const)];
  }
}

function lookup_source(drawings, target) {
  let $ = $list.find(drawings, (entry) => { return entry[0] === target; });
  if ($ instanceof Ok) {
    let src = $[0][1];
    return src;
  } else {
    return default_code;
  }
}

export function init(_) {
  let $ = $data.load_library($examples.all);
  let current_name = $.current;
  let drawings = $.drawings;
  let initial_source = lookup_source(drawings, current_name);
  let $1 = evaluate_and_render(initial_shape_slider, initial_source);
  let err = $1[0];
  let draw_fx = $1[1];
  let model = new Model(
    current_name,
    drawings,
    initial_source,
    true,
    err,
    initial_shape_slider,
    1.0,
    false,
    false,
  );
  return [
    model,
    $effect.batch(
      listPrepend(
        $editor.mount(initial_source, (var0) => { return new SetCode(var0); }),
        listPrepend(draw_fx, $List$Empty$const),
      ),
    ),
  ];
}

function set_speed_effect(rate) {
  return $effect.from((_) => { return $render.set_speed(rate); });
}

function reset_clock_effect() {
  return $effect.from((_) => { return $render.reset_clock(); });
}

function set_game_mode_effect(enabled) {
  return $effect.from((_) => { return $render.set_game_mode(enabled); });
}

function restart_game_effect() {
  return $effect.from((_) => { return $render.restart_game(); });
}

function parse_float(s) {
  let $ = $float.parse(s);
  if ($ instanceof Ok) {
    return $;
  } else {
    let _pipe = $int.parse(s);
    return $result.map(_pipe, $int.to_float);
  }
}

function update_drawing(drawings, target, new_source) {
  return $list.map(
    drawings,
    (entry) => {
      let name = entry[0];
      let $ = name === target;
      if ($) {
        return [name, new_source];
      } else {
        return entry;
      }
    },
  );
}

function persist(current_name, drawings) {
  return $data.save_library(new Library(current_name, drawings));
}

export function update(model, msg) {
  if (msg instanceof SetCode) {
    let text = msg[0];
    let updated_drawings = update_drawing(
      model.drawings,
      model.current_name,
      text,
    );
    persist(model.current_name, updated_drawings);
    let $ = evaluate_and_render(model.shape_slider, text);
    let err = $[0];
    let draw_fx = $[1];
    return [
      new Model(
        model.current_name,
        updated_drawings,
        text,
        model.code_open,
        err,
        model.shape_slider,
        model.speed,
        model.paused,
        model.game_mode,
      ),
      draw_fx,
    ];
  } else if (msg instanceof SetShapeSlider) {
    let raw = msg[0];
    let $ = $int.parse(raw);
    if ($ instanceof Ok) {
      let val = $[0];
      let $1 = evaluate_and_render(val, model.source);
      let err = $1[0];
      let draw_fx = $1[1];
      return [
        new Model(
          model.current_name,
          model.drawings,
          model.source,
          model.code_open,
          err,
          val,
          model.speed,
          model.paused,
          model.game_mode,
        ),
        draw_fx,
      ];
    } else {
      return [model, $effect.none()];
    }
  } else if (msg instanceof SetSpeed) {
    let raw = msg[0];
    let $ = parse_float(raw);
    if ($ instanceof Ok) {
      let rate = $[0];
      return [
        new Model(
          model.current_name,
          model.drawings,
          model.source,
          model.code_open,
          model.error,
          model.shape_slider,
          rate,
          false,
          model.game_mode,
        ),
        set_speed_effect(rate),
      ];
    } else {
      return [model, $effect.none()];
    }
  } else if (msg instanceof TogglePause) {
    let next_paused = !model.paused;
    let _block;
    if (next_paused) {
      _block = 0.0;
    } else {
      _block = model.speed;
    }
    let applied_speed = _block;
    return [
      new Model(
        model.current_name,
        model.drawings,
        model.source,
        model.code_open,
        model.error,
        model.shape_slider,
        model.speed,
        next_paused,
        model.game_mode,
      ),
      set_speed_effect(applied_speed),
    ];
  } else if (msg instanceof ResetClock) {
    return [model, reset_clock_effect()];
  } else if (msg instanceof ToggleGameMode) {
    let next_mode = !model.game_mode;
    let $ = model.paused;
    if (next_mode && $) {
      return [
        new Model(
          model.current_name,
          model.drawings,
          model.source,
          model.code_open,
          model.error,
          model.shape_slider,
          model.speed,
          false,
          true,
        ),
        $effect.batch(
          listPrepend(
            set_speed_effect(model.speed),
            listPrepend(set_game_mode_effect(true), $List$Empty$const),
          ),
        ),
      ];
    } else {
      return [
        new Model(
          model.current_name,
          model.drawings,
          model.source,
          model.code_open,
          model.error,
          model.shape_slider,
          model.speed,
          model.paused,
          next_mode,
        ),
        set_game_mode_effect(next_mode),
      ];
    }
  } else if (msg instanceof RestartGame) {
    return [model, restart_game_effect()];
  } else if (msg instanceof SelectDrawing) {
    let $ = msg[0];
    if ($ === "") {
      let name = $string.trim($data.prompt_drawing_name());
      if (name === "") {
        return [model, $effect.none()];
      } else {
        let new_name = name;
        let exists = $list.any(
          model.drawings,
          (entry) => { return entry[0] === new_name; },
        );
        let _block;
        if (exists) {
          _block = [model.drawings, lookup_source(model.drawings, new_name)];
        } else {
          _block = [
            $list.append(
              model.drawings,
              listPrepend([new_name, default_code], $List$Empty$const),
            ),
            default_code,
          ];
        }
        let $1 = _block;
        let next_drawings = $1[0];
        let next_source = $1[1];
        persist(new_name, next_drawings);
        let $2 = evaluate_and_render(model.shape_slider, next_source);
        let err = $2[0];
        let draw_fx = $2[1];
        let _block$1;
        let $3 = model.game_mode;
        if ($3) {
          _block$1 = restart_game_effect();
        } else {
          _block$1 = reset_clock_effect();
        }
        let extra_fx = _block$1;
        return [
          new Model(
            new_name,
            next_drawings,
            next_source,
            model.code_open,
            err,
            model.shape_slider,
            model.speed,
            model.paused,
            model.game_mode,
          ),
          $effect.batch(
            listPrepend(
              $editor.mount(
                next_source,
                (var0) => { return new SetCode(var0); },
              ),
              listPrepend(draw_fx, listPrepend(extra_fx, $List$Empty$const)),
            ),
          ),
        ];
      }
    } else {
      let name = $;
      let next_source = lookup_source(model.drawings, name);
      persist(name, model.drawings);
      let $1 = evaluate_and_render(model.shape_slider, next_source);
      let err = $1[0];
      let draw_fx = $1[1];
      let _block;
      let $2 = model.game_mode;
      if ($2) {
        _block = restart_game_effect();
      } else {
        _block = reset_clock_effect();
      }
      let extra_fx = _block;
      return [
        new Model(
          name,
          model.drawings,
          next_source,
          model.code_open,
          err,
          model.shape_slider,
          model.speed,
          model.paused,
          model.game_mode,
        ),
        $effect.batch(
          listPrepend(
            $editor.mount(next_source, (var0) => { return new SetCode(var0); }),
            listPrepend(draw_fx, listPrepend(extra_fx, $List$Empty$const)),
          ),
        ),
      ];
    }
  } else {
    return [
      new Model(
        model.current_name,
        model.drawings,
        model.source,
        !model.code_open,
        model.error,
        model.shape_slider,
        model.speed,
        model.paused,
        model.game_mode,
      ),
      $effect.none(),
    ];
  }
}

function view_error(error) {
  if (error instanceof Some) {
    let msg = error[0];
    return $html.pre(
      listPrepend($attr.class$("error-banner"), $List$Empty$const),
      listPrepend($html.text(msg), $List$Empty$const),
    );
  } else {
    return $element.none();
  }
}

function view_reveal_code(model) {
  let $ = model.code_open;
  if ($) {
    return $element.none();
  } else {
    return $html.button(
      listPrepend(
        $attr.class$("icon-btn"),
        listPrepend(
          $attr.attribute("title", "Show code"),
          listPrepend($event.on_click(Msg$ToggleCode$const), $List$Empty$const),
        ),
      ),
      listPrepend($html.text("⟩"), $List$Empty$const),
    );
  }
}

function view_controls(model) {
  let _block;
  let $ = model.paused;
  if ($) {
    _block = "▶";
  } else {
    _block = "⏸";
  }
  let pause_label = _block;
  let _block$1;
  let $1 = model.game_mode;
  if ($1) {
    _block$1 = "game-btn active";
  } else {
    _block$1 = "game-btn";
  }
  let game_btn_class = _block$1;
  let _block$2;
  let $2 = model.game_mode;
  if ($2) {
    _block$2 = "Exit Phase Dash";
  } else {
    _block$2 = "Play Phase Dash";
  }
  let game_btn_label = _block$2;
  return $html.div(
    listPrepend($attr.class$("control-bar"), $List$Empty$const),
    listPrepend(
      view_reveal_code(model),
      listPrepend(
        $html.select(
          listPrepend(
            $attr.class$("drawing-select"),
            listPrepend(
              $attr.attribute("data-test-id", "drawing-select"),
              listPrepend(
                $attr.value(model.current_name),
                listPrepend(
                  $event.on_change(
                    (var0) => { return new SelectDrawing(var0); },
                  ),
                  $List$Empty$const,
                ),
              ),
            ),
          ),
          $list.append(
            $list.map(
              model.drawings,
              (entry) => {
                let name = entry[0];
                return $html.option(
                  listPrepend(
                    $attr.value(name),
                    listPrepend(
                      $attr.selected(name === model.current_name),
                      $List$Empty$const,
                    ),
                  ),
                  name,
                );
              },
            ),
            listPrepend(
              $html.option(
                listPrepend($attr.value(""), $List$Empty$const),
                "+ New drawing...",
              ),
              $List$Empty$const,
            ),
          ),
        ),
        listPrepend(
          $html.label(
            listPrepend($attr.class$("slider-control"), $List$Empty$const),
            listPrepend(
              $html.span(
                $List$Empty$const,
                listPrepend(
                  $html.text("Shape: " + $int.to_string(model.shape_slider)),
                  $List$Empty$const,
                ),
              ),
              listPrepend(
                $html.input(
                  listPrepend(
                    $attr.type_("range"),
                    listPrepend(
                      $attr.attribute("data-test-id", "shape-slider"),
                      listPrepend(
                        $attr.attribute("min", "0"),
                        listPrepend(
                          $attr.attribute("max", "100"),
                          listPrepend(
                            $attr.value($int.to_string(model.shape_slider)),
                            listPrepend(
                              $event.on_input(
                                (var0) => { return new SetShapeSlider(var0); },
                              ),
                              listPrepend(
                                $event.on_change(
                                  (var0) => { return new SetShapeSlider(var0); },
                                ),
                                $List$Empty$const,
                              ),
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
                $List$Empty$const,
              ),
            ),
          ),
          listPrepend(
            $html.label(
              listPrepend($attr.class$("slider-control"), $List$Empty$const),
              listPrepend(
                $html.span(
                  $List$Empty$const,
                  listPrepend(
                    $html.text(
                      ("Speed: " + $float.to_string(model.speed)) + "x",
                    ),
                    $List$Empty$const,
                  ),
                ),
                listPrepend(
                  $html.input(
                    listPrepend(
                      $attr.type_("range"),
                      listPrepend(
                        $attr.attribute("data-test-id", "speed-slider"),
                        listPrepend(
                          $attr.attribute("min", "-3"),
                          listPrepend(
                            $attr.attribute("max", "3"),
                            listPrepend(
                              $attr.attribute("step", "0.1"),
                              listPrepend(
                                $attr.value($float.to_string(model.speed)),
                                listPrepend(
                                  $event.on_input(
                                    (var0) => { return new SetSpeed(var0); },
                                  ),
                                  listPrepend(
                                    $event.on_change(
                                      (var0) => { return new SetSpeed(var0); },
                                    ),
                                    $List$Empty$const,
                                  ),
                                ),
                              ),
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
                  $List$Empty$const,
                ),
              ),
            ),
            listPrepend(
              $html.button(
                listPrepend(
                  $attr.class$("icon-btn"),
                  listPrepend(
                    $attr.attribute("title", "Play / Pause"),
                    listPrepend(
                      $event.on_click(Msg$TogglePause$const),
                      $List$Empty$const,
                    ),
                  ),
                ),
                listPrepend($html.text(pause_label), $List$Empty$const),
              ),
              listPrepend(
                $html.button(
                  listPrepend(
                    $attr.class$("icon-btn"),
                    listPrepend(
                      $attr.attribute("title", "Reset animation"),
                      listPrepend(
                        $event.on_click(Msg$ResetClock$const),
                        $List$Empty$const,
                      ),
                    ),
                  ),
                  listPrepend($html.text("↺"), $List$Empty$const),
                ),
                listPrepend(
                  $html.button(
                    listPrepend(
                      $attr.class$(game_btn_class),
                      listPrepend(
                        $attr.attribute("title", "Toggle Phase Dash game mode"),
                        listPrepend(
                          $event.on_click(Msg$ToggleGameMode$const),
                          $List$Empty$const,
                        ),
                      ),
                    ),
                    listPrepend($html.text(game_btn_label), $List$Empty$const),
                  ),
                  listPrepend(
                    (() => {
                      let $3 = model.game_mode;
                      if ($3) {
                        return $html.button(
                          listPrepend(
                            $attr.class$("icon-btn"),
                            listPrepend(
                              $attr.attribute("title", "Restart Phase Dash"),
                              listPrepend(
                                $event.on_click(Msg$RestartGame$const),
                                $List$Empty$const,
                              ),
                            ),
                          ),
                          listPrepend($html.text("Restart"), $List$Empty$const),
                        );
                      } else {
                        return $element.none();
                      }
                    })(),
                    $List$Empty$const,
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    ),
  );
}

function view_anim(model) {
  return $html.div(
    listPrepend($attr.class$("anim-col"), $List$Empty$const),
    listPrepend(
      view_controls(model),
      listPrepend(
        $html.div(
          listPrepend($attr.class$("canvas-area"), $List$Empty$const),
          listPrepend(
            $html.canvas(
              listPrepend(
                $attr.id("animation-canvas"),
                listPrepend($attr.class$("canvas"), $List$Empty$const),
              ),
            ),
            listPrepend(view_error(model.error), $List$Empty$const),
          ),
        ),
        $List$Empty$const,
      ),
    ),
  );
}

export function view(model) {
  let _block;
  let $ = model.code_open;
  if ($) {
    _block = "app";
  } else {
    _block = "app code-hidden";
  }
  let app_class = _block;
  return $html.div(
    listPrepend($attr.class$(app_class), $List$Empty$const),
    listPrepend(
      $html.div(
        listPrepend($attr.class$("code-col"), $List$Empty$const),
        listPrepend($editor.view_panel(Msg$ToggleCode$const), $List$Empty$const),
      ),
      listPrepend(view_anim(model), $List$Empty$const),
    ),
  );
}

export function main() {
  let app = $lustre.application(init, update, view);
  let $ = $lustre.start(app, "#app", undefined);
  if (!($ instanceof Ok)) {
    throw makeError(
      "let_assert",
      FILEPATH,
      "app",
      464,
      "main",
      "Pattern match failed, no pattern matched the value.",
      {
        value: $,
        start: 13355,
        end: 13404,
        pattern_start: 13366,
        pattern_end: 13371
      }
    )
  }
  return undefined;
}
