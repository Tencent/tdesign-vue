import { mount } from '@vue/test-utils';
import MockDate from 'mockdate';
import { nextTick } from 'vue';
import { BrowseIcon, LockOnIcon } from 'tdesign-icons-vue';
import dayjs from 'dayjs';
import DatePicker from '@/src/date-picker/index.ts';

// 固定时间，当使用 new Date() 时，返回固定时间，防止“当前时间”的副作用影响，导致 snapshot 变更，mockdate 插件见 https://github.com/boblauer/MockDate
MockDate.set('2020-12-28');

// every component needs four parts: props/events/slots/functions.
describe('DatePicker', () => {
  // 面板 teleport 到 body，用例之间清理残留节点，
  // 否则 document.querySelector 会命中上一个用例遗留的面板
  afterEach(() => {
    document.body.innerHTML = '';
  });

  // test props api
  describe(':props', () => {
    it('', () => {
      const wrapper = mount({
        render() {
          return <DatePicker />;
        },
      });
      expect(wrapper.exists()).toBe(true);
    });
  });

  it(':value', () => {
    const wrapper = mount({
      render() {
        return <DatePicker value={'1998-11-11'} />;
      },
    });
    expect(wrapper.element).toMatchSnapshot();
  });

  it(':mode', () => {
    const wrapper = mount({
      render() {
        return <DatePicker mode={'year'} />;
      },
    });
    expect(wrapper.element).toMatchSnapshot();
  });

  it(':range', () => {
    const wrapper = mount({
      render() {
        const testRange = [
          '2018-08', // new Date(2017, 7)
          '2028-04', // new Date(2027, 3)
        ];
        return <DatePicker value={testRange} range />;
      },
    });
    expect(wrapper.element).toMatchSnapshot();
  });

  it('clearable', async () => {
    const wrapper = mount({
      render() {
        return <DatePicker defaultValue={'2022-09-14'} clearable></DatePicker>;
      },
    });
    const input = wrapper.find('.t-input');
    await input.trigger('mouseenter');
    await nextTick();
    expect(wrapper.find('.t-input__suffix-clear').exists()).toBeTruthy();
  });

  it('disabled', () => {
    const wrapper = mount({
      render() {
        return <DatePicker disabled />;
      },
    });
    const inputInner = wrapper.find('.t-input__inner');
    expect(inputInner.element.disabled).toBe(true);
  });

  it('enableTimePicker', async () => {
    const wrapper = mount({
      render() {
        return <DatePicker enableTimePicker />;
      },
    });
    wrapper.find('.t-input').trigger('click');
    await nextTick();
    expect(document.querySelector('.t-date-picker__panel-time')).not.toBe(null);
  });

  it('firstDayOfWeek', async () => {
    const wrapper = mount(DatePicker, {
      propsData: {
        firstDayOfWeek: 3,
      },
    });
    wrapper.find('.t-input').trigger('click');
    await nextTick();
    const weekElement = document.querySelector('.t-date-picker__table table thead tr th');
    // firstDayOfWeek: 3 => 周三为一周起始，首列表头应为「三」
    expect(weekElement.innerHTML).toEqual('三');
  });

  it('format', async () => {
    // defaultValue
    const wrapper = mount({
      render() {
        return <DatePicker defaultValue={'2022-09-14 16:30:20'} format={'YYYY-MM-DD'} />;
      },
    });
    const inputElement1 = wrapper.find('.t-input__inner');
    expect(inputElement1.element.value).toEqual('2022-09-14');

    // value
    const wrapper2 = mount({
      render() {
        return <DatePicker value={'2022-09-14 16:30:20'} format={'YYYY-MM-DD'} />;
      },
    });
    const inputElement2 = wrapper2.find('.t-input__inner');
    expect(inputElement2.element.value).toEqual('2022-09-14');
  });

  it('inputProps', () => {
    const wrapper = mount(DatePicker, {
      propsData: {
        inputProps: { inputClass: 'test-inputClass' },
      },
    });
    expect(wrapper.find('.t-input').classes()).toContain('test-inputClass');
  });

  it('mode week', async () => {
    const wrapper = mount({
      render() {
        return <DatePicker mode={'week'} value={'2022-37th'} />;
      },
    });
    wrapper.find('.t-input').trigger('click');
    await nextTick();
    expect(document.querySelector('.t-date-picker__panel-week')).not.toBe(null);
  });

  it('mode month', async () => {
    const wrapper = mount({
      render() {
        return <DatePicker mode={'month'} />;
      },
    });
    wrapper.find('.t-input').trigger('click');
    await nextTick();
    expect(document.querySelector('.t-date-picker__panel-month')).not.toBe(null);
  });

  it('mode quarter', async () => {
    const wrapper = mount({
      render() {
        return <DatePicker mode={'quarter'} />;
      },
    });
    wrapper.find('.t-input').trigger('click');
    await nextTick();
    expect(document.querySelector('.t-date-picker__panel-quarter')).not.toBe(null);
  });

  it('mode year', async () => {
    const wrapper = mount({
      render() {
        return <DatePicker mode={'year'} />;
      },
    });
    wrapper.find('.t-input').trigger('click');
    await nextTick();
    expect(document.querySelector('.t-date-picker__panel-year')).not.toBe(null);
  });

  it('placeholder', () => {
    const wrapper = mount({
      render() {
        return <DatePicker />;
      },
    });
    expect(wrapper.find('input').element.placeholder).toEqual('请选择日期');
  });

  it('popupProps', async () => {
    const wrapper = mount({
      render() {
        return <DatePicker popupProps={{ showArrow: true }} />;
      },
    });
    wrapper.find('.t-input').trigger('click');
    await nextTick();
    expect(document.querySelector('.t-popup__arrow')).not.toBe(null);
  });

  it('prefixIcon suffixIcon', () => {
    const wrapper = mount({
      render() {
        return <DatePicker prefixIcon={() => <BrowseIcon />} suffixIcon={() => <LockOnIcon />} />;
      },
    });
    expect(wrapper.find('.t-icon-browse')).not.toBe(null);
    expect(wrapper.find('.t-icon-lock-on')).not.toBe(null);
  });

  it('presets bottom top', async () => {
    const presets = {
      昨天: dayjs().subtract(1, 'day').format('YYYY-MM-DD'),
    };
    const wrapper = mount({
      render() {
        return <DatePicker presets={presets} />;
      },
    });
    wrapper.find('.t-input').trigger('click');
    await nextTick();
    expect(document.querySelector('.t-date-picker__presets .t-button__text').innerHTML).toContain('昨天');
  });

  test('status', () => {
    const wrapper = mount({
      render() {
        return <DatePicker status={'warning'} />;
      },
    });
    expect(wrapper.find('.t-input').classes()).toContain('t-is-warning');
  });

  // test exposure function
  describe('function', () => {
    // issue #3770: allowInput + disabledDate 手动输入禁用日期仍可确认
    it('allowInput + disabledDate: 输入禁用日期回车不应生效', async () => {
      MockDate.set('2020-12-28');
      const changeFn = vi.fn();
      // 禁用 2020-11-11
      const disabledDate = (d) => d.getFullYear() === 2020 && d.getMonth() === 10 && d.getDate() === 11;
      const wrapper = mount({
        render() {
          return <DatePicker allowInput disableDate={disabledDate} onChange={changeFn} />;
        },
      });
      await nextTick();
      const input = wrapper.find('input');
      await input.setValue('2020-11-11');
      await nextTick();
      // 模拟回车确认
      await input.trigger('keydown.enter');
      await nextTick();
      // 禁用日期不应触发 change
      expect(changeFn).not.toHaveBeenCalled();
      // 输入框回退到空或原值，不保留禁用日期
      expect(input.element.value).not.toBe('2020-11-11');
      MockDate.reset();
    });

    it('onBlur', async () => {
      const blurFn = vi.fn();
      const wrapper = mount({
        render() {
          return <DatePicker allowInput onBlur={blurFn} />;
        },
      });
      const InputDom = wrapper.find('input');
      InputDom.trigger('blur');
      expect(blurFn).toBeCalledTimes(1);
    });
  });

  // test popupProps.onVisibleChange
  describe('popupProps.onVisibleChange', () => {
    afterEach(() => {
      document.querySelectorAll('.t-popup').forEach((node) => node?.remove());
    });

    const getLatestPanel = () => {
      const panels = document.querySelectorAll('.t-date-picker__panel-container');
      return panels[panels.length - 1];
    };

    it('点击清除按钮关闭面板时触发 onVisibleChange，visible=false 且 trigger=trigger-element-close', async () => {
      const onVisibleChange = vi.fn();
      const wrapper = mount(
        {
          render() {
            return <DatePicker defaultValue={'2022-09-14'} clearable popupProps={{ onVisibleChange }} />;
          },
        },
        { attachTo: document.body },
      );
      // 打开面板
      wrapper.find('.t-input').trigger('click');
      await nextTick();
      // hover 输入框以显示清除按钮
      wrapper.find('.t-input').trigger('mouseenter');
      await nextTick();
      // 触发清除
      wrapper.find('.t-input__suffix-clear').trigger('click');
      await nextTick();
      // 验证 onVisibleChange 被调用过：visible=false, trigger=trigger-element-close, 且带事件对象
      expect(onVisibleChange).toHaveBeenCalledWith(
        false,
        expect.objectContaining({
          trigger: 'trigger-element-close',
          e: expect.anything(),
        }),
      );
    });

    it('选日期后关闭面板时触发 onVisibleChange，visible=false 且 trigger=trigger-element-close', async () => {
      const onVisibleChange = vi.fn();
      const wrapper = mount(
        {
          render() {
            return <DatePicker popupProps={{ onVisibleChange }} />;
          },
        },
        { attachTo: document.body },
      );
      // 打开面板
      wrapper.find('.t-input').trigger('click');
      await nextTick();
      await nextTick();
      await nextTick(); // 等待面板完全打开
      onVisibleChange.mockClear();
      // 点击日期
      const cell = getLatestPanel()?.querySelector(
        '.t-date-picker__panel-date .t-date-picker__cell:not(.t-is-disabled)',
      );
      if (cell) {
        cell.click();
      }
      await nextTick();
      await nextTick(); // 等待面板关闭动画完成
      // 验证 onVisibleChange 被调用过：visible=false, trigger=trigger-element-close
      expect(onVisibleChange).toHaveBeenCalledWith(
        false,
        expect.objectContaining({
          trigger: 'trigger-element-close',
          e: expect.anything(),
        }),
      );
    });

    it('点击预设按钮关闭面板时触发 onVisibleChange，visible=false 且 trigger=trigger-element-close', async () => {
      const onVisibleChange = vi.fn();
      const presets = {
        昨天: dayjs().subtract(1, 'day').format('YYYY-MM-DD'),
      };
      const wrapper = mount(
        {
          render() {
            return <DatePicker presets={presets} popupProps={{ onVisibleChange }} />;
          },
        },
        { attachTo: document.body },
      );
      // 打开面板
      wrapper.find('.t-input').trigger('click');
      await nextTick();
      await nextTick();
      onVisibleChange.mockClear();
      // 点击预设按钮
      const presetButton = getLatestPanel()?.querySelector('.t-date-picker__presets .t-button');
      if (presetButton) {
        presetButton.click();
      }
      await nextTick();
      // 验证 onVisibleChange 被调用过：visible=false, trigger=trigger-element-close
      expect(onVisibleChange).toHaveBeenCalledWith(
        false,
        expect.objectContaining({
          trigger: 'trigger-element-close',
          e: expect.anything(),
        }),
      );
    });

    it('readonly 状态下不触发关闭事件', async () => {
      const onVisibleChange = vi.fn();
      const wrapper = mount(
        {
          render() {
            return <DatePicker readonly defaultValue={'2022-09-14'} clearable popupProps={{ onVisibleChange }} />;
          },
        },
        { attachTo: document.body },
      );
      // 打开面板
      wrapper.find('.t-input').trigger('click');
      await nextTick();
      // hover 输入框以显示清除按钮
      wrapper.find('.t-input').trigger('mouseenter');
      await nextTick();
      // 触发清除
      wrapper.find('.t-input__suffix-clear').trigger('click');
      await nextTick();
      // 验证 onVisibleChange 没有被调用（readonly 状态）
      expect(onVisibleChange).not.toHaveBeenCalled();
    });
  });
});
