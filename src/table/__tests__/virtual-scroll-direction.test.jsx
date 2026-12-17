import { mount } from '@vue/test-utils';
import { BaseTable } from '..';

const columns = Array.from({ length: 100 }, (_, index) => ({
  colKey: `field${index}`,
  title: `Field ${index}`,
  width: 100,
}));

describe('table virtual scroll direction', () => {
  it('defaults to vertical and switches column virtualization with direction', async () => {
    const wrapper = mount(BaseTable, {
      propsData: {
        rowKey: 'id',
        columns,
        data: [{ id: 1 }],
        scroll: { type: 'virtual' },
      },
    });
    const cellCount = () => wrapper.findAll('tbody td:not([data-virtual-x-placeholder])').length;
    expect(cellCount()).toBe(100);
    await wrapper.setProps({ scroll: { type: 'virtual', direction: 'horizontal' } });
    expect(cellCount()).toBeLessThan(30);
    expect(wrapper.find('[data-virtual-x-placeholder]').exists()).toBe(true);
    await wrapper.setProps({ scroll: { type: 'virtual', direction: 'vertical' } });
    expect(cellCount()).toBe(100);
    expect(wrapper.find('[data-virtual-x-placeholder]').exists()).toBe(false);
    wrapper.destroy();
  });
});
