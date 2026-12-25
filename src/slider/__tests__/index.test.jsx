import { mount } from '@vue/test-utils';
import Vue, { nextTick } from 'vue';
import Slider from '@/src/slider/index.ts';
import TInputNumber from '@/src/input-number/index.ts';

// every component needs four parts: props/events/slots/functions.
describe('Slider', () => {
  // test props api
  describe(':props', () => {
    it('', () => {
      const wrapper = mount({
        render() {
          return <Slider></Slider>;
        },
      });
      // 写入快照
      expect(wrapper.element).toMatchSnapshot();
    });
    it('disabled', () => {
      const wrapper = mount({
        render() {
          return <Slider disabled={true}></Slider>;
        },
      });
      expect(wrapper.find('.t-is-disabled').exists()).toBe(true);
    });
    it('inputNumberProps', () => {
      const inputNumberPropsNormalWrapper = mount({
        render() {
          return <Slider inputNumberProps></Slider>;
        },
      });
      expect(inputNumberPropsNormalWrapper.find('.t-input-number').exists()).toBe(true);
      expect(inputNumberPropsNormalWrapper.find('.t-input-number--column').exists()).toBe(true);
      const inputNumberPropsRowWrapper = mount({
        render() {
          return <Slider inputNumberProps={{ theme: 'row' }}></Slider>;
        },
      });
      expect(inputNumberPropsRowWrapper.find('.t-input-number--row').exists()).toBe(true);
    });
    it('max and min', () => {
      const wrapper = mount({
        render() {
          return <Slider min={10} max={50}></Slider>;
        },
      });
      expect(wrapper.find('.t-slider').attributes('aria-valuemax')).toBe('50');
      expect(wrapper.find('.t-slider').attributes('aria-valuemin')).toBe('10');
    });
    it('layout', () => {
      const wrapper = mount({
        render() {
          return <Slider layout="vertical"></Slider>;
        },
      });
      // 配置layout属性为vertical，且rail的样式为垂直方向 height 100%
      expect(wrapper.find('.t-slider--vertical').exists()).toBe(true);
      expect(wrapper.find('.t-slider__rail').attributes('style')).toBe('height: 100%;');
    });
    describe('rangeDraggable', () => {
      function setup(props = {}) {
        const onChange = vi.fn();
        const onChangeEnd = vi.fn();
        const wrapper = mount(Slider, {
          propsData: {
            range: true,
            rangeDraggable: true,
            label: false,
            defaultValue: [20, 40],
            ...props,
            onChange,
            onChangeEnd,
          },
        });
        const rail = wrapper.find('.t-slider__rail').element;
        const track = wrapper.find('.t-slider__track');
        vi.spyOn(rail, 'getBoundingClientRect').mockReturnValue({ width: 100, height: 100, left: 0 });
        Object.defineProperty(rail, 'clientWidth', { value: 100 });
        track.element.setPointerCapture = vi.fn();
        const pointer = (type, pos, pointerId = 1) => track.trigger(type, {
          pointerId,
          button: 0,
          clientX: pos,
          clientY: pos,
        });
        return {
          wrapper,
          track,
          pointer,
          onChange,
          onChangeEnd,
        };
      }

      it('moves both handles by the same step and ignores the click after release', async () => {
        const {
          wrapper, track, pointer, onChange, onChangeEnd,
        } = setup({
          min: 8,
          max: 18,
          step: 0.5,
          defaultValue: [9, 11],
        });
        await pointer('pointerdown', 20);
        await pointer('pointermove', 69);
        await pointer('pointermove', 71);
        expect(onChange.mock.calls).toEqual([[[14, 16]]]);
        expect(onChangeEnd).not.toHaveBeenCalled();
        await pointer('pointerup', 71);
        await track.trigger('click', { clientX: 71 });
        expect(onChangeEnd.mock.calls).toEqual([[[14, 16]]]);
        expect(onChange).toHaveBeenCalledTimes(1);
        wrapper.destroy();
      });

      it('preserves the vertical range at both bounds and when moving back', async () => {
        const {
          wrapper, pointer, onChange, onChangeEnd,
        } = setup({
          layout: 'vertical',
          min: -1,
          max: 1,
          step: 0.1,
          defaultValue: [-0.4, 0.2],
        });
        await pointer('pointerdown', 55);
        await pointer('pointermove', -20);
        await pointer('pointermove', 160);
        await pointer('pointermove', 40);
        await pointer('pointerup', 40);
        expect(onChange.mock.calls).toEqual([[[0.4, 1]], [[-1, -0.4]], [[-0.1, 0.5]]]);
        expect(onChangeEnd.mock.calls).toEqual([[[-0.1, 0.5]]]);
        wrapper.destroy();
      });

      it('keeps normal track clicks and does not commit a blocked drag', async () => {
        const {
          wrapper, track, pointer, onChange, onChangeEnd,
        } = setup({ defaultValue: [0, 40] });
        await pointer('pointerdown', 20);
        await pointer('pointermove', 5);
        await pointer('pointerup', 5);
        await track.trigger('click', { clientX: 5 });
        expect(onChange).not.toHaveBeenCalled();
        expect(onChangeEnd).not.toHaveBeenCalled();
        await pointer('pointerdown', 25);
        await pointer('pointerup', 25);
        await track.trigger('click', { clientX: 25 });
        expect(onChange).toHaveBeenCalledWith([0, 25]);
        wrapper.destroy();
      });

      it.each(['pointercancel', 'lostpointercapture'])('ignores other pointers and stops on %s', async (type) => {
        const {
          wrapper, pointer, onChange, onChangeEnd,
        } = setup();
        await pointer('pointerdown', 30);
        await pointer('pointermove', 60, 2);
        await pointer('pointermove', 40);
        await pointer(type, 40);
        await pointer('pointermove', 50);
        await pointer('pointerup', 50);
        expect(onChange.mock.calls).toEqual([[[30, 50]]]);
        expect(onChangeEnd).not.toHaveBeenCalled();
        wrapper.destroy();
      });

      it('does not commit a change rejected by the parent', async () => {
        const {
          wrapper, pointer, onChange, onChangeEnd,
        } = setup({ value: [20, 40] });
        await pointer('pointerdown', 30);
        await pointer('pointermove', 40);
        await pointer('pointerup', 40);
        expect(onChange).toHaveBeenCalledWith([30, 50]);
        expect(onChangeEnd).not.toHaveBeenCalled();
        wrapper.destroy();
      });

      it('stops tracking when range dragging is disabled', async () => {
        const {
          wrapper, pointer, onChange, onChangeEnd,
        } = setup();
        await pointer('pointerdown', 30);
        await wrapper.setProps({ rangeDraggable: false });
        await wrapper.setProps({ rangeDraggable: true });
        await pointer('pointermove', 50);
        await pointer('pointerup', 50);
        expect(onChange).not.toHaveBeenCalled();
        expect(onChangeEnd).not.toHaveBeenCalled();
        wrapper.destroy();
      });

      it.each([{ rangeDraggable: undefined }, { disabled: true }, { range: false, defaultValue: 30 }])(
        'does not drag the track with %o',
        async (props) => {
          const {
            wrapper, pointer, onChange, onChangeEnd,
          } = setup(props);
          await pointer('pointerdown', 30);
          await pointer('pointermove', 50);
          await pointer('pointerup', 50);
          expect(onChange).not.toHaveBeenCalled();
          expect(onChangeEnd).not.toHaveBeenCalled();
          wrapper.destroy();
        },
      );
    });
    it('range', () => {
      const wrapper = mount({
        render() {
          return <Slider layout="vertical" range></Slider>;
        },
      });
      // 配置range属性 存在两个游标button
      expect(wrapper.findAll('.t-slider__button').length).toBe(2);
    });
    it('defaultValue', async () => {
      const wrapper = mount({
        render() {
          return (
            <div style="200px">
              <Slider inputNumberProps={{ theme: 'row' }}></Slider>
            </div>
          );
        },
      });
      wrapper.find('.t-input-number__increase').trigger('click');
      await nextTick();
      // 非受控用法 不需要在onChange中更新value值
      expect(wrapper.find('.t-slider__button-wrapper').attributes('style')).toBe('left: 1%;');
    });

    it('value', async () => {
      const wrapper = mount({
        render() {
          return (
            <div style="200px">
              <Slider value={0} inputNumberProps={{ theme: 'row' }}></Slider>
            </div>
          );
        },
      });
      wrapper.find('.t-input-number__increase').trigger('click');
      await nextTick();
      // 受控用法 需要在onChange中更新value值
      expect(wrapper.find('.t-slider__button-wrapper').attributes('style')).toBe('left: 0%;');
    });
  });
});

// 测试Slider下的marks传参模板
describe('Slider [marks]', () => {
  const wrapper = mount(Slider, {
    propsData: {
      inputNumberProps: { theme: 'column' },
      value: 2,
      marks: {
        0: '0°C',
        8: '8°C',
        12: '12°C',
        37: '37°C',
        // 这里单元测试不支持传递node节点
        // 50: <strong style="color: #1989FA">50°C</strong>,
        // 60: <button style="color: #1989FA">60°C</button>,
      },
    },
  });
  // 渲染是否正确
  it('render right', () => {
    expect(wrapper.html()).toContain('aria-valuetext="2"');
    expect(wrapper.html()).toContain('37°C');
    expect(wrapper.element).toMatchSnapshot();
  });

  // 输入框输入20
  it('change value on input-number', (done) => {
    // console.log(wrapper.findComponent(TInputNumber).vm);
    Vue.nextTick(() => {
      wrapper.findComponent(TInputNumber).vm.$emit('change', 20);
      done();
    });
  });

  // 检查内部函数是否返回正确
  it('call setValues()', () => {
    expect(wrapper.vm.setValues(1000)).toBe(100);
  });
});

describe('Slider [vertical-marks]', () => {
  const wrapper = mount(Slider, {
    propsData: {
      value: [30, 70],
      layout: 'vertical',
      range: true,
      marks: {
        0: '0°C',
        8: '8°C',
        12: '12°C',
        37: '37°C',
        // 这里单元测试不支持传递node节点
        // 50: <strong style="color: #1989FA">50°C</strong>,
        // 60: <button style="color: #1989FA">60°C</button>,
      },
    },
  });
  // 渲染是否正确
  it('render right', () => {
    expect(wrapper.html()).toContain('aria-valuetext="30-70"');
    expect(wrapper.html()).toContain('37°C');
    expect(wrapper.element).toMatchSnapshot();
  });
});
